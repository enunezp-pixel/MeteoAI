import json
import sys

path = '/etc/meteo/config.json'
with open(path, 'r') as f:
    config = json.load(f)

config['base_datos']['ruta'] = '/var/lib/meteo/meteo.db'
config['base_datos']['tabla'] = 'meteo'

with open(path, 'w') as f:
    json.dump(config, f, indent=4)
