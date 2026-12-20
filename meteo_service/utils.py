import math
import logging
from datetime import datetime

logger = logging.getLogger("meteo.utils")

def convert_unit(key, val):
    if val is None: return None
    key_lower = key.lower()
    # US -> Metric conversions if needed
    if 'temp' in key_lower: return round((val - 32) * 5/9, 1) # F -> C
    if 'baromet' in key_lower or 'press' in key_lower: return round(val * 33.8639, 1) # inHg -> mbar
    if 'speed' in key_lower or 'gust' in key_lower or 'vel' in key_lower or 'rafaga' in key_lower: return round(val * 1.60934, 2) # mph -> km/h
    if 'rain' in key_lower or 'lluvia' in key_lower: return round(val * 25.4, 2) # in -> mm
    return val

def calculate_dewpoint(temp, humidity):
    if temp is None or humidity is None: return None
    # Magnus formula
    a = 17.27
    b = 237.7
    alpha = ((a * temp) / (b + temp)) + math.log(humidity/100.0)
    return round((b * alpha) / (a - alpha), 2)

def calculate_cloud_base(temp, dewpoint):
    if temp is None or dewpoint is None: return None
    # (Temp - Dewpoint) * 125 (meters per degree difference)
    return round((temp - dewpoint) * 125, 0)

def calculate_apparent_temp(temp, humidity, wind_speed):
    if temp is None: return None
    
    # Wind Chill (for < 10°C)
    if temp <= 10 and wind_speed is not None and wind_speed > 1.3:
        v_kmh = wind_speed * 3.6
        wc = 13.12 + 0.6215*temp - 11.37*(v_kmh**0.16) + 0.3965*temp*(v_kmh**0.16)
        return round(wc, 1)
        
    # Heat Index (for > 20°C)
    if temp >= 20 and humidity is not None and humidity > 40:
        T = temp
        R = humidity
        hi = -8.78469475556 + 1.61139411*T + 2.33854883889*R - 0.183062721*T*R \
             - 0.0353313511111*(T**2) - 0.00535163395556*(R**2) + 0.00121889462222*(T**2)*R \
             + 0.000451485031111*T*(R**2) - 0.00000199416222222*(T**2)*(R**2)
        return round(hi, 1)
        
    return temp

def calculate_et_penman_monteith(temp_c, humidity, wind_ms, radiation_wm2, pressure_mb=1013.25, interval_minutes=5):
    try:
        if None in [temp_c, humidity, wind_ms, radiation_wm2]: return 0.0
        
        # Penman-Monteith simplified for 5min interval
        delta = (4098 * (0.6108 * math.exp(17.27 * temp_c / (temp_c + 237.3)))) / ((temp_c + 237.3) ** 2)
        gamma = 0.665 * 10**-3 * pressure_mb
        es = 0.6108 * math.exp(17.27 * temp_c / (temp_c + 237.3))
        ea = es * (humidity / 100.0)
        
        # Rn: Net radiation (simplified: 0.77 * Rs for grass)
        rn_mj = (radiation_wm2 * 0.77 * 60 * interval_minutes) / 10**6
        g = 0 # Ground flux (ignored for short intervals)
        
        t_ms = (0.408 * delta * (rn_mj - g) + gamma * (900 / (temp_c + 273)) * wind_ms * (es - ea)) / (delta + gamma * (1 + 0.34 * wind_ms))
        
        return round(max(0.0, t_ms), 4)
    except:
        return 0.0

def calculate_cloud_coverage(radiation_wm2, timestamp, latitude=42.88, longitude=-8.54):
    try:
        if radiation_wm2 is None or radiation_wm2 < 5: return 0.0
        
        dt = datetime.fromtimestamp(timestamp)
        day_of_year = dt.timetuple().tm_yday
        hour = dt.hour + dt.minute / 60.0
        
        # Theoretical max solar radiation (Simplified)
        phi = math.radians(latitude)
        declination = 0.409 * math.sin(2 * math.pi * day_of_year / 365 - 1.39)
        ha = (hour - 12) * math.pi / 12
        elevation = math.asin(math.sin(phi) * math.sin(declination) + math.cos(phi) * math.cos(declination) * math.cos(ha))
        
        if elevation <= 0: return 100.0
        
        # Max theoretical radiation at surface (simplified)
        max_rad = 1367 * 0.75 * math.sin(elevation)
        if max_rad <= 0: return 100.0
        
        ratio = radiation_wm2 / max_rad
        if ratio >= 0.8: return 0.0
        if ratio <= 0.2: return 100.0
        
        coverage = 100.0 * (1.0 - (ratio - 0.2) / 0.6)
        return round(max(0.0, min(100.0, coverage)), 1)
    except:
        return 0.0

def calculate_sunshine(radiation_wm2, threshold=120, interval_minutes=5):
    """
    Returns the fraction of an hour of sunshine for this interval.
    E.g. for a 5-minute interval: returns 5/60 = 0.0833 if radiation >= threshold, else 0.0.
    When summed across all intervals, this gives actual sunshine hours.
    """
    if radiation_wm2 is None: return 0.0
    return round(interval_minutes / 60.0, 4) if radiation_wm2 >= threshold else 0.0
