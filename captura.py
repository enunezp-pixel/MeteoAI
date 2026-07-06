#!/usr/bin/env python3
"""
Servidor meteorológico para WeeWX con MQTT
- MQTT: cada mensaje individual
- WeeWX DB: solo cada 5 minutos (promedios)
"""

import socket
import json
import time
import threading
import sqlite3
import os
import queue
import paho.mqtt.client as mqtt
from datetime import datetime, timedelta
from collections import defaultdict
import math
import ssl

# ============================================================================
# CONFIGURACIÓN
# ============================================================================

class ConfiguracionCompleta:
    """Configuración completa para WeeWX + MQTT"""

    def __init__(self, archivo_config='config_completo.json'):
        self.archivo_config = archivo_config
        self.cargar_config()

    def cargar_config(self):
        """Cargar configuración"""
        config_default = {
            "unidades": "internacional",
            "puerto": 9002,
            "intervalo_minutos": 5,

            "base_datos": {
                "habilitado": True,
                "ruta": "/var/lib/weewx/weewx.sdb",
                "tabla": "archive",
                "timeout": 10
            },

            "mqtt": {
                "habilitado": True,
                "servidor": "localhost",
                "puerto": 1883,
                "usuario": "",
                "password": "",
                "topic_base": "estacion/meteo",
                "qos": 0,
                "retain": False,
                "tls": False,
                "topic_individual": "estacion/meteo/actual",
                "topic_promedios": "estacion/meteo/promedio",
                "publicar_individual": True
            }
        }

        try:
            with open(self.archivo_config, 'r') as f:
                config_cargada = json.load(f)
                self.config = self.mezclar_configuraciones(config_default, config_cargada)
            print(f"✅ Configuración cargada: {self.archivo_config}")
        except FileNotFoundError:
            print(f"📄 Creando archivo de configuración: {self.archivo_config}")
            self.config = config_default
            self.guardar_config()
        except Exception as e:
            print(f"⚠️  Error cargando configuración: {e}")
            self.config = config_default

        self.unidades = self.config.get('unidades', 'internacional').lower()

        print(f"🔧 Modo de unidades: {self.unidades}")
        print(f"⏰ Intervalo DB: {self.config.get('intervalo_minutos', 5)} minutos")

        if self.config.get('base_datos', {}).get('habilitado', True):
            db_config = self.config.get('base_datos', {})
            print(f"🗄️  Base de datos: {db_config.get('ruta', 'deshabilitada')}")

        if self.config.get('mqtt', {}).get('habilitado', True):
            mqtt_config = self.config.get('mqtt', {})
            print(f"📡 MQTT: {mqtt_config.get('servidor', 'deshabilitado')}:{mqtt_config.get('puerto', 1883)}")
            print(f"   Topic individual: {mqtt_config.get('topic_individual', 'estacion/meteo/actual')}")
            print(f"   Topic promedios: {mqtt_config.get('topic_promedios', 'estacion/meteo/promedio')}")

    def mezclar_configuraciones(self, default, loaded):
        """Mezclar configuraciones anidadas"""
        result = default.copy()
        for key, value in loaded.items():
            if key in result and isinstance(result[key], dict) and isinstance(value, dict):
                result[key] = self.mezclar_configuraciones(result[key], value)
            else:
                result[key] = value
        return result

    def guardar_config(self):
        """Guardar configuración"""
        try:
            with open(self.archivo_config, 'w') as f:
                json.dump(self.config, f, indent=2)
            print(f"💾 Configuración guardada: {self.archivo_config}")
        except Exception as e:
            print(f"❌ Error guardando configuración: {e}")

    def convertir_valor(self, tipo, valor_str):
        """Convertir valor según tipo y unidades"""
        if not valor_str:
            return None

        try:
            valor = float(valor_str)

            if self.unidades == 'internacional':
                # Conversiones a unidades internacionales
                if tipo == 'temperatura':  # °F a °C
                    return round((valor - 32) * 5/9, 1)
                elif tipo == 'presion':  # inHg a mbar
                    return round(valor * 33.86389, 1)
                elif tipo == 'velocidad':  # mph a m/s
                    return round(valor * 0.44704, 2)
                elif tipo == 'lluvia':  # in a mm
                    return round(valor * 25.4, 2)
                else:  # Para humedad, dirección, radiación, UV (no se convierten)
                    return round(valor, 1) if tipo in ['humedad', 'direccion'] else round(valor, 2)
            else:
                # Modo imperial, mantener valores originales
                return round(valor, 1) if tipo in ['temperatura', 'humedad', 'direccion'] else round(valor, 2)

        except (ValueError, TypeError):
            return None

    def get_unidad_weewx(self, nombre_columna):
        """Obtener unidad de medida para columna WeeWX"""
        unidades_metric = {
            'inTemp': '°C', 'outTemp': '°C',
            'pressure': 'mbar', 'altimeter': 'mbar',
            'windSpeed': 'm/s', 'windGust': 'm/s',
            'rainRate': 'mm/h', 'rain': 'mm',
            'radiation': 'W/m²',
            'inHumidity': '%', 'outHumidity': '%',
            'windDir': '°', 'UV': ''
        }

        unidades_us = {
            'inTemp': '°F', 'outTemp': '°F',
            'pressure': 'inHg', 'altimeter': 'inHg',
            'windSpeed': 'mph', 'windGust': 'mph',
            'rainRate': 'in/h', 'rain': 'in',
            'radiation': 'W/m²',
            'inHumidity': '%', 'outHumidity': '%',
            'windDir': '°', 'UV': ''
        }

        if self.unidades == 'internacional':
            return unidades_metric.get(nombre_columna, '')
        else:
            return unidades_us.get(nombre_columna, '')

    def get_usunits(self):
        """Obtener valor usUnits para WeeWX"""
        return 16 if self.unidades == 'internacional' else 1

# ============================================================================
# MANEJO DE BASE DE DATOS WEEWX (solo cada 5 minutos)
# ============================================================================

class WeeWXDatabase:
    """Manejador de base de datos WeeWX - solo cada 5 minutos"""

    def __init__(self, config):
        self.config = config
        self.habilitado = config.config.get('base_datos', {}).get('habilitado', True)

        if not self.habilitado:
            print("🗄️  Base de datos deshabilitada en configuración")
            return

        db_config = config.config.get('base_datos', {})
        self.db_path = db_config.get('ruta', '/var/lib/weewx/weewx.sdb')
        self.tabla = db_config.get('tabla', 'archive')
        self.timeout = db_config.get('timeout', 10)

        # Obtener columnas existentes en la tabla WeeWX
        self.columnas_existentes = self.obtener_columnas_existentes()

        # Queue para operaciones de BD
        self.db_queue = queue.Queue()
        self.db_thread = None
        self.running = True

        # Iniciar hilo de base de datos
        self.iniciar_hilo_bd()

    def obtener_columnas_existentes(self):
        """Obtener columnas que realmente existen en la tabla WeeWX"""
        try:
            conn = sqlite3.connect(self.db_path, timeout=self.timeout)
            cursor = conn.cursor()

            cursor.execute(f"PRAGMA table_info({self.tabla})")
            columnas_info = cursor.fetchall()

            columnas = {col[1] for col in columnas_info}

            print("📋 Columnas WeeWX disponibles:")
            for col in sorted(columnas):
                if col not in ['dateTime', 'usUnits', 'interval']:
                    print(f"   - {col}")

            conn.close()
            return columnas

        except sqlite3.Error as e:
            print(f"❌ Error obteniendo columnas WeeWX: {e}")
            return set()

    def iniciar_hilo_bd(self):
        """Iniciar hilo dedicado para operaciones de BD"""
        self.db_thread = threading.Thread(target=self.procesar_cola_bd, daemon=True)
        self.db_thread.start()
        print(f"🗄️  Hilo de base de datos iniciado")

    def procesar_cola_bd(self):
        """Procesar operaciones de base de datos"""
        conn = None

        while self.running:
            try:
                operacion = self.db_queue.get(timeout=1.0)

                if conn is None:
                    try:
                        conn = sqlite3.connect(self.db_path, timeout=self.timeout)
                    except sqlite3.Error as e:
                        print(f"❌ Error conectando a BD: {e}")
                        conn = None
                        self.db_queue.task_done()
                        continue

                try:
                    if operacion['tipo'] == 'insertar_promedio':
                        self._ejecutar_insertar_promedio(conn, operacion['timestamp'], operacion['promedios'])
                    elif operacion['tipo'] == 'cerrar':
                        break

                except sqlite3.Error as e:
                    print(f"❌ Error en operación BD: {e}")
                    try:
                        conn.close()
                    except:
                        pass
                    conn = None

                finally:
                    self.db_queue.task_done()

            except queue.Empty:
                continue
            except Exception as e:
                print(f"❌ Error en hilo BD: {e}")

        if conn:
            try:
                conn.close()
            except:
                pass

    def _ejecutar_insertar_promedio(self, conn, timestamp, promedios_weewx):
        """Insertar promedio en BD WeeWX"""
        cursor = conn.cursor()

        # WeeWX espera timestamp UNIX
        timestamp_unix = int(timestamp.timestamp())

        # Añadir campos obligatorios de WeeWX
        datos_filtrados = {
            'dateTime': timestamp_unix,
            'usUnits': self.config.get_usunits(),
            'interval': self.config.config.get('intervalo_minutos', 5) * 60
        }

        # Filtrar solo columnas que existen en la tabla WeeWX
        for columna, valor in promedios_weewx.items():
            if columna != '_muestras' and valor is not None and columna in self.columnas_existentes:
                datos_filtrados[columna] = valor

        if len(datos_filtrados) <= 3:  # Solo campos obligatorios
            print("⚠️  No hay datos válidos para insertar en WeeWX")
            return

        # Crear consulta SQL
        columnas = ', '.join(datos_filtrados.keys())
        placeholders = ', '.join(['?' for _ in datos_filtrados])
        valores = list(datos_filtrados.values())

        sql = f"INSERT INTO {self.tabla} ({columnas}) VALUES ({placeholders})"

        # Ejecutar inserción
        cursor.execute(sql, valores)
        conn.commit()

        campos_insertados = len(datos_filtrados) - 3  # Excluyendo dateTime, usUnits, interval
        print(f"💾 WeeWX: Insertado promedio ({campos_insertados} campos)")

    def insertar_promedio(self, timestamp, promedios_weewx):
        """Insertar promedio en la base de datos WeeWX (cada 5 minutos)"""
        if not self.habilitado:
            return True

        try:
            self.db_queue.put({
                'tipo': 'insertar_promedio',
                'timestamp': timestamp,
                'promedios': promedios_weewx
            })
            return True

        except Exception as e:
            print(f"❌ Error encolando operación BD: {e}")
            return False

    def cerrar(self):
        """Cerrar conexión a la base de datos"""
        if not self.habilitado:
            return

        self.running = False

        try:
            self.db_queue.put({'tipo': 'cerrar'})
        except:
            pass

        if self.db_thread and self.db_thread.is_alive():
            self.db_thread.join(timeout=5.0)

        print("🔌 Base de datos cerrada")

# ============================================================================
# CLIENTE MQTT (cada mensaje individual)
# ============================================================================

class ClienteMQTTIndividual:
    """Cliente MQTT que publica cada mensaje individual"""

    def __init__(self, config):
        self.config = config
        mqtt_config = config.config.get('mqtt', {})
        self.habilitado = mqtt_config.get('habilitado', True)

        if not self.habilitado:
            print("📡 MQTT deshabilitado en configuración")
            self.client = None
            return

        # Configuración MQTT
        self.servidor = mqtt_config.get('servidor', 'localhost')
        self.puerto = mqtt_config.get('puerto', 1883)
        self.usuario = mqtt_config.get('usuario', '')
        self.password = mqtt_config.get('password', '')
        self.topic_base = mqtt_config.get('topic_base', 'estacion/meteo')
        self.topic_individual = mqtt_config.get('topic_individual', f"{self.topic_base}/actual")
        self.topic_promedios = mqtt_config.get('topic_promedios', f"{self.topic_base}/promedio")
        self.qos = mqtt_config.get('qos', 0)
        self.retain = mqtt_config.get('retain', False)
        self.tls = mqtt_config.get('tls', False)
        self.publicar_individual = mqtt_config.get('publicar_individual', True)

        # Crear cliente MQTT
        self.client = mqtt.Client()
        self.client.on_connect = self.on_connect
        self.client.on_disconnect = self.on_disconnect

        if self.usuario:
            self.client.username_pw_set(self.usuario, self.password)

        if self.tls:
            self.client.tls_set(cert_reqs=ssl.CERT_NONE)
            self.client.tls_insecure_set(True)

        self.conectado = False
        self.contador_individual = 0
        self.contador_promedios = 0

        print(f"📡 MQTT configurado: {self.servidor}:{self.puerto}")
        print(f"   Topic individual: {self.topic_individual} (CADA MENSAJE)")
        print(f"   Topic promedios: {self.topic_promedios} (cada 5 min)")
        print(f"   Topics por campo: {'SÍ' if self.publicar_individual else 'NO'}")

    def on_connect(self, client, userdata, flags, rc):
        """Callback de conexión MQTT"""
        if rc == 0:
            print("✅ Conectado al servidor MQTT")
            self.conectado = True
        else:
            print(f"❌ Error conectando MQTT: Código {rc}")
            self.conectado = False

    def on_disconnect(self, client, userdata, rc):
        """Callback de desconexión MQTT"""
        self.conectado = False
        if rc != 0:
            print(f"⚠️  Desconectado de MQTT, código: {rc}")

    def conectar(self):
        """Conectar al servidor MQTT"""
        if not self.habilitado or not self.client:
            return False

        try:
            self.client.connect(self.servidor, self.puerto, 60)
            self.client.loop_start()

            for _ in range(10):
                if self.conectado:
                    return True
                time.sleep(0.5)

            print("⚠️  Timeout conectando a MQTT")
            return False

        except Exception as e:
            print(f"❌ Error conectando a MQTT: {e}")
            return False

    def publicar_dato_individual(self, datos_weewx, timestamp):
        """Publicar dato individual por MQTT (CADA MENSAJE)"""
        if not self.habilitado or not self.conectado:
            return False

        try:
            # Preparar mensaje individual completo
            mensaje_completo = {
                'timestamp': timestamp.isoformat(),
                'unidades': self.config.unidades,
                'datos': {}
            }

            # Publicar cada campo individualmente si está habilitado
            for columna_weewx, valor in datos_weewx.items():
                if valor is not None:
                    unidad = self.config.get_unidad_weewx(columna_weewx)
                    mensaje_completo['datos'][columna_weewx] = {
                        'valor': valor,
                        'unidad': unidad
                    }

                    # Publicar en topic individual por campo
                    if self.publicar_individual:
                        topic_campo = f"{self.topic_base}/{columna_weewx}"
                        result = self.client.publish(
                            topic_campo,
                            str(valor),
                            qos=self.qos,
                            retain=self.retain
                        )

                        if result.rc != mqtt.MQTT_ERR_SUCCESS:
                            print(f"⚠️  Error publicando {topic_campo}")

            # Publicar mensaje completo
            payload = json.dumps(mensaje_completo, ensure_ascii=False)
            result = self.client.publish(
                self.topic_individual,
                payload,
                qos=self.qos,
                retain=self.retain
            )

            if result.rc == mqtt.MQTT_ERR_SUCCESS:
                self.contador_individual += 1
                if self.contador_individual % 10 == 0:
                    print(f"📤 MQTT: {self.contador_individual} mensajes individuales enviados")
                return True
            else:
                print(f"❌ Error publicando MQTT individual: Código {result.rc}")
                return False

        except Exception as e:
            print(f"❌ Error publicando MQTT individual: {e}")
            return False

    def publicar_promedio(self, promedios_weewx, inicio_intervalo, fin_intervalo):
        """Publicar promedio por MQTT (cada 5 minutos)"""
        if not self.habilitado or not self.conectado:
            return False

        try:
            # Preparar mensaje de promedio
            mensaje_promedio = {
                'intervalo_inicio': inicio_intervalo.strftime('%Y-%m-%d %H:%M:%S'),
                'intervalo_fin': fin_intervalo.strftime('%Y-%m-%d %H:%M:%S'),
                'muestras': promedios_weewx.get('_muestras', 0),
                'unidades': self.config.unidades,
                'promedios': {}
            }

            # Añadir cada promedio
            for columna_weewx, valor in promedios_weewx.items():
                if columna_weewx != '_muestras' and valor is not None:
                    unidad = self.config.get_unidad_weewx(columna_weewx)
                    mensaje_promedio['promedios'][columna_weewx] = {
                        'valor': valor,
                        'unidad': unidad
                    }

            # Publicar mensaje de promedio
            payload = json.dumps(mensaje_promedio, ensure_ascii=False)
            result = self.client.publish(
                self.topic_promedios,
                payload,
                qos=self.qos,
                retain=self.retain
            )

            if result.rc == mqtt.MQTT_ERR_SUCCESS:
                self.contador_promedios += 1
                print(f"📤 MQTT PROMEDIO: Publicado intervalo {inicio_intervalo.strftime('%H:%M')}-{fin_intervalo.strftime('%H:%M')}")
                return True
            else:
                print(f"❌ Error publicando MQTT promedio: Código {result.rc}")
                return False

        except Exception as e:
            print(f"❌ Error publicando MQTT promedio: {e}")
            return False

    def desconectar(self):
        """Desconectar del servidor MQTT"""
        if self.client:
            self.client.loop_stop()
            self.client.disconnect()
            print("🔌 Desconectado de MQTT")

    def get_estadisticas(self):
        """Obtener estadísticas de publicaciones"""
        return {
            'individuales': self.contador_individual,
            'promedios': self.contador_promedios,
            'conectado': self.conectado
        }

# ============================================================================
# SERVIDOR PRINCIPAL
# ============================================================================

class ServidorMeteorologico:
    def __init__(self, config_file='config_completo.json'):
        # Cargar configuración
        self.config = ConfiguracionCompleta(config_file)

        # Base de datos WeeWX (solo promedios cada 5 minutos)
        self.db = WeeWXDatabase(self.config)

        # Cliente MQTT (cada mensaje individual)
        self.mqtt = ClienteMQTTIndividual(self.config)
        if self.mqtt.habilitado:
            if not self.mqtt.conectar():
                print("⚠️  No se pudo conectar a MQTT, continuando sin MQTT...")

        # Puerto HTTP
        self.puerto = self.config.config.get('puerto', 9002)
        self.intervalo_minutos = self.config.config.get('intervalo_minutos', 5)

        # Buffer de datos para promedios
        self.buffer = []  # (timestamp, datos_weewx)
        self.lock = threading.Lock()
        self.contador_muestras = 0
        self.ultimo_intervalo_procesado = None

        # Mostrar información
        self.mostrar_info()

    def mostrar_info(self):
        """Mostrar información del servidor"""
        print("\n" + "="*70)
        print("🌤️  SERVIDOR METEOROLÓGICO")
        print("="*70)
        print(f"📍 Puerto HTTP: {self.puerto}")
        print(f"🌍 Unidades: {self.config.unidades.upper()}")
        print(f"⏰ Intervalo WeeWX DB: cada {self.intervalo_minutos} minutos")
        print(f"📡 MQTT: CADA MENSAJE individual")

        if self.db.habilitado:
            print(f"🗄️  WeeWX DB: HABILITADA (solo promedios cada {self.intervalo_minutos} min)")
        else:
            print(f"🗄️  WeeWX DB: DESHABILITADA")

        if self.mqtt.habilitado:
            status = "CONECTADO" if self.mqtt.conectado else "DESCONECTADO"
            print(f"📡 MQTT: {status} (cada mensaje)")
        else:
            print(f"📡 MQTT: DESHABILITADO")

        print("="*70 + "\n")

    def parsear_datos(self, datos_raw):
        """Parsear datos HTTP de la estación"""
        try:
            texto = datos_raw.decode('utf-8', errors='ignore')

            # Buscar cuerpo del POST
            if '\r\n\r\n' in texto:
                cuerpo = texto.split('\r\n\r\n')[1]
            else:
                cuerpo = texto

            # Parsear parámetros
            params = {}
            for item in cuerpo.strip().split('&'):
                if '=' in item:
                    key, val = item.split('=', 1)
                    params[key] = val

            return params
        except Exception as e:
            print(f"❌ Error parseando datos: {e}")
            return {}

    def procesar_a_weewx(self, datos_originales):
        """Convertir a formato WeeWX - solo campos existentes"""
        datos_weewx = {}

        # Mapeo de campos a WeeWX (solo los que probablemente existen)
        mapeo_campos = {
            'tempinf': ('inTemp', 'temperatura'),
            'humidityin': ('inHumidity', 'humedad'),
            'baromrelin': ('pressure', 'presion'),
            'solarradiation': ('radiation', 'radiacion'),
            'tempf': ('outTemp', 'temperatura'),
            'humidity': ('outHumidity', 'humedad'),
            'windspeedmph': ('windSpeed', 'velocidad'),
            'winddir': ('windDir', 'direccion'),
            'windgustmph': ('windGust', 'velocidad'),
            'rainratein': ('rainRate', 'lluvia'),
            'uv': ('UV', 'uv')
        }

        for campo_orig, (campo_weewx, tipo) in mapeo_campos.items():
            if campo_orig in datos_originales:
                valor = datos_originales[campo_orig]
                valor_convertido = self.config.convertir_valor(tipo, valor)
                if valor_convertido is not None:
                    datos_weewx[campo_weewx] = valor_convertido

        return datos_weewx, datos_originales

    def procesar_y_mostrar(self, datos_weewx, num_muestra):
        """Procesar y mostrar dato individual"""
        now = datetime.now()
        print(f"[{now.strftime('%H:%M:%S')}] 📥 Muestra #{num_muestra}")

        # Mostrar campos principales
        campos_a_mostrar = [
            ('outTemp', '🌡️  Exterior'),
            ('pressure', '📊 Presión'),
            ('windSpeed', '💨 Viento'),
            ('outHumidity', '💧 Humedad'),
            ('rainRate', '🌧️  Lluvia'),
            ('radiation', '☀️  Radiación')
        ]

        for campo, etiqueta in campos_a_mostrar:
            if campo in datos_weewx and datos_weewx[campo] is not None:
                unidad = self.config.get_unidad_weewx(campo)
                print(f"   {etiqueta}: {datos_weewx[campo]} {unidad}")

    def procesador_intervalos_weewx(self):
        """Procesar intervalos cada X minutos para WeeWX DB"""
        print(f"⏰ Procesador WeeWX iniciado - Intervalos de {self.intervalo_minutos} minutos")

        while True:
            try:
                now = datetime.now()

                # Verificar si estamos en un minuto múltiplo de 5
                if now.minute % self.intervalo_minutos == 0 and now.second == 0:
                    # Este es el inicio de un nuevo intervalo
                    # Procesar el intervalo anterior para WeeWX
                    fin_intervalo = now.replace(second=0, microsecond=0)
                    inicio_intervalo = fin_intervalo - timedelta(minutes=self.intervalo_minutos)

                    # Verificar que no procesemos el mismo intervalo dos veces
                    if self.ultimo_intervalo_procesado != inicio_intervalo:
                        print(f"\n⏰ PROCESANDO INTERVALO WEEWX {inicio_intervalo.strftime('%H:%M')}-{fin_intervalo.strftime('%H:%M')}")

                        with self.lock:
                            # Obtener datos de este intervalo
                            datos_intervalo = []
                            for ts, datos in self.buffer:
                                if inicio_intervalo <= ts < fin_intervalo:
                                    datos_intervalo.append(datos)

                            # Calcular promedios si hay datos
                            if datos_intervalo:
                                promedios = self.calcular_promedios(datos_intervalo)

                                if promedios and promedios['_muestras'] > 0:
                                    # Guardar en WeeWX DB (solo aquí, cada 5 min)
                                    if self.db.habilitado:
                                        self.db.insertar_promedio(fin_intervalo, promedios)

                                    # Publicar promedio por MQTT
                                    if self.mqtt.habilitado:
                                        self.mqtt.publicar_promedio(promedios, inicio_intervalo, fin_intervalo)

                                    # Limpiar buffer procesado
                                    self.buffer = [(ts, d) for ts, d in self.buffer if ts >= fin_intervalo]

                                    self.ultimo_intervalo_procesado = inicio_intervalo
                            else:
                                print("   ⚠️  No hay datos para WeeWX en este intervalo")

                time.sleep(1)  # Verificar cada segundo

            except Exception as e:
                print(f"⚠️  Error en procesador WeeWX: {e}")
                import traceback
                traceback.print_exc()
                time.sleep(10)

    def calcular_promedios(self, datos_lista):
        """Calcular promedios de datos WeeWX"""
        if not datos_lista:
            return None

        acum = defaultdict(list)
        for datos in datos_lista:
            for campo, valor in datos.items():
                if isinstance(valor, (int, float)):
                    acum[campo].append(valor)

        promedios = {'_muestras': len(datos_lista)}

        for campo, valores in acum.items():
            if valores:
                if campo == 'windDir':
                    # Promedio circular para dirección del viento
                    angulos = [math.radians(v) for v in valores]
                    x = sum(math.cos(a) for a in angulos) / len(valores)
                    y = sum(math.sin(a) for a in angulos) / len(valores)
                    avg_rad = math.atan2(y, x)
                    avg_deg = math.degrees(avg_rad)
                    if avg_deg < 0:
                        avg_deg += 360
                    promedios[campo] = round(avg_deg, 1)
                else:
                    promedios[campo] = round(sum(valores) / len(valores), 2)

        return promedios

    def ejecutar(self):
        """Ejecutar servidor principal"""
        # Iniciar procesador de intervalos para WeeWX
        hilo_procesador = threading.Thread(target=self.procesador_intervalos_weewx, daemon=True)
        hilo_procesador.start()

        # Socket server
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            s.bind(('0.0.0.0', self.puerto))
            s.listen(5)

            print(f"🚀 Servidor listo en puerto {self.puerto}")
            print("📡 Esperando datos de la estación...\n")

            try:
                while True:
                    conn, addr = s.accept()
                    with conn:
                        data = conn.recv(4096)
                        if data:
                            # Parsear datos
                            datos_orig = self.parsear_datos(data)

                            if datos_orig:
                                # Convertir a formato WeeWX
                                datos_weewx, _ = self.procesar_a_weewx(datos_orig)

                                # Mostrar dato individual
                                self.contador_muestras += 1
                                self.procesar_y_mostrar(datos_weewx, self.contador_muestras)

                                # Publicar por MQTT (CADA MENSAJE)
                                timestamp = datetime.now()
                                if self.mqtt.habilitado:
                                    self.mqtt.publicar_dato_individual(datos_weewx, timestamp)

                                # Guardar en buffer para promedios WeeWX
                                with self.lock:
                                    self.buffer.append((timestamp, datos_weewx))

                            # Responder a la estación
                            conn.sendall(b"HTTP/1.1 200 OK\r\n\r\nOK")

            except KeyboardInterrupt:
                print("\n\n👋 Servidor detenido por usuario")

                # Procesar datos pendientes del último intervalo
                print("\n💾 Procesando datos pendientes para WeeWX...")
                now = datetime.now()
                fin_intervalo = now.replace(second=0, microsecond=0)
                inicio_intervalo = fin_intervalo - timedelta(minutes=self.intervalo_minutos)

                with self.lock:
                    if self.buffer:
                        datos_intervalo = []
                        for ts, datos in self.buffer:
                            if inicio_intervalo <= ts < fin_intervalo:
                                datos_intervalo.append(datos)

                        if datos_intervalo:
                            promedios = self.calcular_promedios(datos_intervalo)
                            if promedios and promedios['_muestras'] > 0:
                                if self.db.habilitado:
                                    self.db.insertar_promedio(fin_intervalo, promedios)
                                if self.mqtt.habilitado:
                                    self.mqtt.publicar_promedio(promedios, inicio_intervalo, fin_intervalo)

                # Cerrar conexiones
                print("\n🔌 Cerrando conexiones...")
                if self.db.habilitado:
                    self.db.cerrar()
                if self.mqtt.habilitado:
                    self.mqtt.desconectar()

                # Mostrar estadísticas
                print(f"\n📊 ESTADÍSTICAS FINALES:")
                print(f"   Muestras recibidas: {self.contador_muestras}")
                if self.mqtt.habilitado:
                    stats = self.mqtt.get_estadisticas()
                    print(f"   MQTT individuales: {stats['individuales']}")
                    print(f"   MQTT promedios: {stats['promedios']}")
                print("✨ Servidor finalizado")

            except Exception as e:
                print(f"❌ Error en servidor: {e}")
                import traceback
                traceback.print_exc()

                if self.db.habilitado:
                    self.db.cerrar()
                if self.mqtt.habilitado:
                    self.mqtt.desconectar()

# ============================================================================
# EJECUCIÓN
# ============================================================================

if __name__ == "__main__":
    import sys

    config_file = 'config_completo.json'
    if len(sys.argv) > 1:
        config_file = sys.argv[1]

    # Verificar dependencias
    try:
        import paho.mqtt.client
    except ImportError:
        print("❌ ERROR: paho-mqtt no está instalado.")
        print("Instalar con: pip install paho-mqtt")
        sys.exit(1)

    # Ejecutar servidor
    try:
        servidor = ServidorMeteorologico(config_file)
        servidor.ejecutar()
    except KeyboardInterrupt:
        print("\n👋 Programa terminado")
    except Exception as e:
        print(f"❌ Error fatal: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
