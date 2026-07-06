import json
import logging
import paho.mqtt.client as mqtt
from config import Config

logger = logging.getLogger("meteo.mqtt")

class MQTTClient:
    def __init__(self, config: Config):
        self.config = config
        # Use websockets if port is 8000
        transport = "websockets" if config.mqtt_port == 8000 else "tcp"
        self.client = mqtt.Client(protocol=mqtt.MQTTv311, transport=transport)
        self.client.on_connect = self._on_connect
        self.client.on_disconnect = self._on_disconnect
        self.connected = False

    def _on_connect(self, client, userdata, flags, rc, properties=None):
        if rc == 0:
            logger.info("✅ MQTT Connected")
            self.connected = True
        else:
            logger.error(f"❌ MQTT Connection failed with code {rc}")

    def _on_disconnect(self, client, userdata, flags, rc, properties=None):
        logger.warning(f"⚠️ MQTT Disconnected (code {rc})")
        self.connected = False

    def start(self):
        if not self.config.mqtt_enabled:
            logger.info("MQTT disabled in config")
            return
            
        try:
            self.client.connect(self.config.mqtt_server, self.config.mqtt_port, 60)
            self.client.loop_start()
        except Exception as e:
            logger.error(f"MQTT Start Error: {e}")

    def publish(self, topic, data):
        if self.connected:
            retain_flag = self.config.data['mqtt'].get('retain', False)
            self.client.publish(topic, json.dumps(data), retain=retain_flag)
