import json
import logging
import os

logger = logging.getLogger("meteo.config")

class Config:
    def __init__(self, path='/etc/meteo/config.json'):
        self.path = path
        self.data = self.load()
        
    def load(self):
        defaults = {
            "puerto_captura": 9002,
            "puerto_api": 3001,
            "titulo": "MeteoAreal",
            "unidades": "internacional",
            "intervalo_minutos": 5,
            "base_datos": {
                "tipo": "sqlite",
                "ruta": "meteo.db",
                "tabla": "meteo",
                "habilitado": True
            },
            "mqtt": {
                "habilitado": True,
                "servidor": "localhost",
                "puerto": 1883,
                "topic_live": "estacion/meteo/actual"
            },
            "localizacion": {
                "latitud": 42.8002,
                "longitud": -8.63527,
                "nombre": "Areal"
            }
        }
        
        # Try primary path, then local path
        paths_to_try = [self.path, 'config.json', 'meteo_service/config.json']
        
        for p in paths_to_try:
            if os.path.exists(p):
                try:
                    with open(p, 'r') as f:
                        loaded = json.load(f)
                        defaults.update(loaded)
                        if 'base_datos' in loaded: defaults['base_datos'].update(loaded['base_datos'])
                        if 'mqtt' in loaded: defaults['mqtt'].update(loaded['mqtt'])
                        if 'localizacion' in loaded: defaults['localizacion'].update(loaded['localizacion'])
                        # Backward compatibility (optional, but following "no quiero usar nombres en ingles")
                        if 'location' in loaded: defaults['localizacion'].update(loaded['location'])
                        logger.info(f"Config loaded from {p}")
                        return defaults
                except Exception as e:
                    logger.warning(f"Error loading config from {p}: {e}")
        
        logger.warning("No config file found, using defaults")
        return defaults

    @property
    def capture_port(self): return self.data.get('puerto', self.data.get('puerto_captura', 9002))
    @property
    def api_port(self): return self.data.get('puerto_api', 3001)
    @property
    def db_path(self): return self.data['base_datos']['ruta']
    @property
    def db_table(self): return self.data['base_datos']['tabla']
    @property
    def title(self): return self.data.get('titulo', 'MeteoAreal')
    @property
    def units(self): return self.data.get('unidades', 'internacional')
    @property
    def mqtt_enabled(self): return self.data['mqtt']['habilitado']
    @property
    def mqtt_server(self): return self.data['mqtt']['servidor']
    @property
    def mqtt_port(self): return self.data['mqtt']['puerto']
    @property
    def mqtt_topic(self): return self.data['mqtt']['topic_live']
    @property
    def latitude(self): 
        loc = self.data.get('localizacion', self.data.get('location', {}))
        return loc.get('latitud', loc.get('latitude'))
    @property
    def longitude(self): 
        loc = self.data.get('localizacion', self.data.get('location', {}))
        return loc.get('longitud', loc.get('longitude'))
    @property
    def groq_model(self):
        return self.data.get('groq_model', os.environ.get('GROQ_MODEL', 'openai/gpt-oss-120b'))
