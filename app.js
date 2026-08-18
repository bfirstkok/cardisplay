const WEATHER_CACHE_KEY = "carSmartDisplay.weather.v1";
const SETTINGS_KEY = "carSmartDisplay.settings.v1";
const DEFAULT_REFRESH_INTERVAL = 10 * 60 * 1000;
const VEHICLE_MODELS = new Set([
  "tesla-model3", "tesla-modely", "porsche-taycan", "mercedes-amg-gt", "bmw-i4",
  "honda-civic", "toyota-yaris", "mini-cooper", "mg4", "ford-ranger",
  "toyota-hilux", "isuzu-dmax", "hyundai-staria", "volvo-xc60"
]);
const VEHICLE_COLORS = {
  mint: "#51e6c1",
  blue: "#4f9dff",
  red: "#ff5e62",
  white: "#f4f7f8",
  yellow: "#f7c948",
  graphite: "#66727a"
};
const VEHICLE_SPECS = {
  "tesla-model3": { label: "Tesla Model 3", type: "fastback", length: 4.69, width: 1.85, bodyHeight: 0.56, cabinLength: 2.48, cabinHeight: 0.68, cabinZ: -0.2, wheelRadius: 0.38 },
  "tesla-modely": { label: "Tesla Model Y", type: "crossover", length: 4.75, width: 1.92, bodyHeight: 0.7, cabinLength: 2.75, cabinHeight: 0.86, cabinZ: -0.2, wheelRadius: 0.41 },
  "porsche-taycan": { label: "Porsche Taycan", type: "sport", length: 4.96, width: 1.97, bodyHeight: 0.48, cabinLength: 2.28, cabinHeight: 0.58, cabinZ: -0.28, wheelRadius: 0.42 },
  "mercedes-amg-gt": { label: "Mercedes-AMG GT", type: "sport", length: 4.73, width: 1.98, bodyHeight: 0.46, cabinLength: 1.9, cabinHeight: 0.56, cabinZ: -0.5, wheelRadius: 0.43 },
  "bmw-i4": { label: "BMW i4", type: "fastback", length: 4.78, width: 1.85, bodyHeight: 0.57, cabinLength: 2.42, cabinHeight: 0.68, cabinZ: -0.18, wheelRadius: 0.39 },
  "honda-civic": { label: "Honda Civic", type: "sedan", length: 4.68, width: 1.8, bodyHeight: 0.59, cabinLength: 2.35, cabinHeight: 0.7, cabinZ: -0.12, wheelRadius: 0.37 },
  "toyota-yaris": { label: "Toyota Yaris", type: "hatchback", length: 4.16, width: 1.73, bodyHeight: 0.64, cabinLength: 2.46, cabinHeight: 0.78, cabinZ: -0.22, wheelRadius: 0.35 },
  "mini-cooper": { label: "MINI Cooper", type: "city", length: 3.88, width: 1.74, bodyHeight: 0.66, cabinLength: 2.25, cabinHeight: 0.82, cabinZ: -0.12, wheelRadius: 0.36 },
  "mg4": { label: "MG4 Electric", type: "hatchback", length: 4.29, width: 1.84, bodyHeight: 0.62, cabinLength: 2.48, cabinHeight: 0.75, cabinZ: -0.2, wheelRadius: 0.37 },
  "ford-ranger": { label: "Ford Ranger", type: "pickup", length: 5.37, width: 1.92, bodyHeight: 0.76, cabinLength: 1.95, cabinHeight: 0.91, cabinZ: 0.72, wheelRadius: 0.44 },
  "toyota-hilux": { label: "Toyota Hilux", type: "pickup", length: 5.33, width: 1.85, bodyHeight: 0.72, cabinLength: 1.9, cabinHeight: 0.87, cabinZ: 0.7, wheelRadius: 0.43 },
  "isuzu-dmax": { label: "Isuzu D-Max", type: "pickup", length: 5.27, width: 1.87, bodyHeight: 0.74, cabinLength: 1.92, cabinHeight: 0.89, cabinZ: 0.69, wheelRadius: 0.43 },
  "hyundai-staria": { label: "Hyundai Staria", type: "van", length: 5.25, width: 2.0, bodyHeight: 0.78, cabinLength: 4.18, cabinHeight: 1.28, cabinZ: -0.08, wheelRadius: 0.4 },
  "volvo-xc60": { label: "Volvo XC60", type: "suv", length: 4.71, width: 1.9, bodyHeight: 0.72, cabinLength: 2.82, cabinHeight: 0.91, cabinZ: -0.18, wheelRadius: 0.41 }
};
const DEFAULT_SETTINGS = {
  unit: "celsius",
  refreshInterval: DEFAULT_REFRESH_INTERVAL,
  showAdvice: true,
  showAirQuality: true,
  useWakeLock: true,
  mapTheme: "auto",
  vehicleModel: "tesla-model3",
  vehicleColor: "mint"
};

const state = {
  settings: loadSettings(),
  lastPosition: null,
  lastWeather: null,
  refreshTimer: null,
  wakeLock: null,
  isRefreshing: false,
  map: null,
  trafficLayer: null,
  trafficVisible: true,
  vehicleMarker: null,
  accuracyCircle: null,
  positionWatchId: null,
  followVehicle: true,
  lastVehiclePosition: null,
  vehicleHeading: 0,
  speedSamples: [],
  currentVehicleSpeed: null,
  lastGpsAccuracy: null,
  googleMapsPromise: null,
  vehicleRenderer: null,
  vehiclePreviewRenderer: null
};

const el = {
  clockTime: document.querySelector("#clockTime"),
  clockDate: document.querySelector("#clockDate"),
  onlineStatus: document.querySelector("#onlineStatus"),
  gpsStatus: document.querySelector("#gpsStatus"),
  wakeStatus: document.querySelector("#wakeStatus"),
  networkText: document.querySelector("#networkText"),
  gpsText: document.querySelector("#gpsText"),
  lastUpdated: document.querySelector("#lastUpdated"),
  messagePanel: document.querySelector("#messagePanel"),
  messageTitle: document.querySelector("#messageTitle"),
  messageText: document.querySelector("#messageText"),
  refreshButton: document.querySelector("#refreshButton"),
  settingsButton: document.querySelector("#settingsButton"),
  settingsDialog: document.querySelector("#settingsDialog"),
  unitSetting: document.querySelector("#unitSetting"),
  refreshIntervalSetting: document.querySelector("#refreshIntervalSetting"),
  adviceSetting: document.querySelector("#adviceSetting"),
  airQualitySetting: document.querySelector("#airQualitySetting"),
  wakeLockSetting: document.querySelector("#wakeLockSetting"),
  vehicleModelSetting: document.querySelector("#vehicleModelSetting"),
  vehicleColorSettings: document.querySelectorAll('input[name="vehicleColor"]'),
  vehiclePreview: document.querySelector("#vehiclePreview"),
  vehicleModelName: document.querySelector("#vehicleModelName"),
  dashboardView: document.querySelector("#dashboardView"),
  mapPanel: document.querySelector(".map-panel"),
  driveHud: document.querySelector(".drive-hud"),
  driveMap: document.querySelector("#driveMap"),
  mapState: document.querySelector("#mapState"),
  trafficLayerButton: document.querySelector("#trafficLayerButton"),
  fullscreenMapButton: document.querySelector("#fullscreenMapButton"),
  followVehicleButton: document.querySelector("#followVehicleButton"),
  zoomInButton: document.querySelector("#zoomInButton"),
  zoomOutButton: document.querySelector("#zoomOutButton"),
  vehicleSpeed: document.querySelector("#vehicleSpeed"),
  trafficStatus: document.querySelector("#trafficStatus"),
  trafficAdvice: document.querySelector("#trafficAdvice"),
  gpsAccuracy: document.querySelector("#gpsAccuracy"),
  vehicleHeading: document.querySelector("#vehicleHeading"),
  currentTemp: document.querySelector("#currentTemp"),
  temperatureUnit: document.querySelector("#temperatureUnit"),
  feelsLike: document.querySelector("#feelsLike"),
  feelsLikeUnit: document.querySelector("#feelsLikeUnit"),
  humidity: document.querySelector("#humidity"),
  windSpeed: document.querySelector("#windSpeed"),
  precipitation: document.querySelector("#precipitation"),
  rainProbability: document.querySelector("#rainProbability"),
  rainBar: document.querySelector("#rainBar"),
  weatherIcon: document.querySelector("#weatherIcon"),
  weatherCondition: document.querySelector("#weatherCondition"),
  drivingAdvice: document.querySelector("#drivingAdvice"),
  advicePanel: document.querySelector("#advicePanel"),
  airPanel: document.querySelector("#airPanel"),
  airMetrics: document.querySelectorAll(".air-metric"),
  pm25: document.querySelector("#pm25"),
  aqi: document.querySelector("#aqi"),
  aqiStatus: document.querySelector("#aqiStatus")
};

document.addEventListener("DOMContentLoaded", init);

function init() {
  bindEvents();
  el.fullscreenMapButton.hidden = !document.fullscreenEnabled;
  applySettingsToControls();
  initializeDrivingMap();
  startPositionTracking();
  updateClock();
  setInterval(updateClock, 1000);
  updateConnectivityStatus();
  renderCachedWeather();
  registerServiceWorker();
  requestWakeLock();
  refreshWeather();
  scheduleAutoRefresh();
}

function bindEvents() {
  el.refreshButton.addEventListener("click", () => refreshWeather({ forceLocation: true }));
  el.settingsButton.addEventListener("click", () => {
    el.settingsDialog.showModal();
    window.requestAnimationFrame(() => {
      ensureVehiclePreviewRenderer();
      applyVehicleAppearance();
    });
  });
  el.followVehicleButton.addEventListener("click", enableVehicleFollow);
  el.trafficLayerButton.addEventListener("click", toggleTrafficLayer);
  el.fullscreenMapButton.addEventListener("click", toggleMapFullscreen);
  el.zoomInButton.addEventListener("click", () => changeMapRange(0.72));
  el.zoomOutButton.addEventListener("click", () => changeMapRange(1.35));

  el.unitSetting.addEventListener("change", () => updateSetting("unit", el.unitSetting.value));
  el.refreshIntervalSetting.addEventListener("change", () => {
    updateSetting("refreshInterval", Number(el.refreshIntervalSetting.value));
    scheduleAutoRefresh();
  });
  el.adviceSetting.addEventListener("change", () => updateSetting("showAdvice", el.adviceSetting.checked));
  el.airQualitySetting.addEventListener("change", () => {
    updateSetting("showAirQuality", el.airQualitySetting.checked);
    refreshWeather();
  });
  el.vehicleModelSetting.addEventListener("change", () => {
    updateSetting("vehicleModel", el.vehicleModelSetting.value);
    applyVehicleAppearance();
  });
  el.vehicleColorSettings.forEach((input) => {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      updateSetting("vehicleColor", input.value);
      applyVehicleAppearance();
    });
  });
  el.wakeLockSetting.addEventListener("change", () => {
    updateSetting("useWakeLock", el.wakeLockSetting.checked);
    if (state.settings.useWakeLock) requestWakeLock();
    else releaseWakeLock();
  });

  window.addEventListener("online", updateConnectivityStatus);
  window.addEventListener("offline", updateConnectivityStatus);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      requestWakeLock();
    }
  });

  window.addEventListener("beforeunload", stopPositionTracking);
  document.addEventListener("fullscreenchange", updateFullscreenMapButton);
}

async function initializeDrivingMap() {
  if (!el.driveMap) return;
  showMapState("กำลังโหลด Google Maps 3D");

  try {
    await loadGoogleMapsApi();
    const { Map, RenderingType, TrafficLayer } = await google.maps.importLibrary("maps");
    const mapCanvas = document.createElement("div");
    mapCanvas.className = "google-map-canvas";
    el.driveMap.replaceChildren(mapCanvas);
    state.map = new Map(mapCanvas, {
      center: { lat: 13.7563, lng: 100.5018 },
      zoom: 17.5,
      tilt: 62,
      heading: 0,
      renderingType: RenderingType.VECTOR,
      tiltInteractionEnabled: true,
      headingInteractionEnabled: true,
      gestureHandling: "greedy",
      disableDefaultUI: true,
      clickableIcons: false,
      styles: [
        { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
        { featureType: "transit", elementType: "labels.icon", stylers: [{ visibility: "off" }] }
      ]
    });
    state.trafficLayer = new TrafficLayer();
    state.trafficLayer.setMap(state.map);

    const vehicleOverlay = document.createElement("div");
    vehicleOverlay.className = "vehicle-marker-shell google-vehicle-overlay";
    vehicleOverlay.hidden = true;
    vehicleOverlay.innerHTML = '<div class="vehicle-marker"><div class="vehicle-direction"></div><div class="vehicle-3d-canvas"></div></div>';

    const vehicleMapOverlay = new google.maps.OverlayView();
    vehicleMapOverlay.position = null;
    vehicleMapOverlay.onAdd = () => {
      vehicleMapOverlay.getPanes().overlayMouseTarget.append(vehicleOverlay);
    };
    vehicleMapOverlay.draw = () => {
      if (!vehicleMapOverlay.position) return;
      const point = vehicleMapOverlay.getProjection().fromLatLngToDivPixel(vehicleMapOverlay.position);
      if (!point) return;
      vehicleOverlay.style.left = `${point.x}px`;
      vehicleOverlay.style.top = `${point.y}px`;
    };
    vehicleMapOverlay.onRemove = () => vehicleOverlay.remove();
    vehicleMapOverlay.setMap(state.map);
    state.vehicleMarker = {
      getElement: () => vehicleOverlay,
      setPosition: ({ latitude, longitude }) => {
        vehicleMapOverlay.position = new google.maps.LatLng(latitude, longitude);
        vehicleMapOverlay.draw();
      }
    };

    state.accuracyCircle = new google.maps.Circle({
      map: state.map,
      clickable: false,
      strokeColor: "#5caaff",
      strokeOpacity: 0.72,
      strokeWeight: 1,
      fillColor: "#5caaff",
      fillOpacity: 0.09,
      visible: false
    });

    const compass = document.createElement("div");
    compass.className = "google-navigation-compass";
    compass.textContent = "N";
    compass.setAttribute("aria-label", "ทิศเหนือ");
    el.driveMap.append(compass);

    ensureMapVehicleRenderer();
    applyVehicleAppearance();
    state.map.addListener("dragstart", disableVehicleFollow);
    if (state.lastPosition) updateVehiclePosition(state.lastPosition);
  } catch (error) {
    console.error("Google Maps 3D initialization failed", error);
    showMapState("เปิด Google Maps ไม่สำเร็จ ตรวจ API key, Billing และ Maps JavaScript API");
  }
}

function loadGoogleMapsApi() {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  if (state.googleMapsPromise) return state.googleMapsPromise;

  const apiKey = window.CAR_DISPLAY_CONFIG?.googleMapsApiKey?.trim();
  if (!apiKey) return Promise.reject(new Error("Google Maps API key is missing"));

  state.googleMapsPromise = new Promise((resolve, reject) => {
    const callbackName = `initCarDisplayGoogleMaps${Date.now()}`;
    window[callbackName] = () => {
      delete window[callbackName];
      resolve();
    };
    window.gm_authFailure = () => {
      showMapState("Google Maps API key ใช้งานไม่ได้หรือยังไม่ได้เปิด Billing");
    };

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&libraries=maps&loading=async&callback=${callbackName}`;
    script.onerror = () => reject(new Error("Google Maps JavaScript API failed to load"));
    document.head.append(script);
  });
  return state.googleMapsPromise;
}

function startPositionTracking() {
  if (!("geolocation" in navigator) || state.positionWatchId !== null) return;

  state.positionWatchId = navigator.geolocation.watchPosition(
    (position) => {
      if (updateVehiclePosition(position)) {
        state.lastPosition = position;
        setGpsAvailable(true);
      }
    },
    (error) => {
      setGpsAvailable(false);
      const message = error.code === 1
        ? "อนุญาต Location เพื่อให้รถเคลื่อนตามตำแหน่งจริง"
        : "กำลังรอสัญญาณ GPS ที่แม่นยำขึ้น";
      showMapState(message);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 15000
    }
  );
}

function stopPositionTracking() {
  if (state.positionWatchId === null || !("geolocation" in navigator)) return;
  navigator.geolocation.clearWatch(state.positionWatchId);
  state.positionWatchId = null;
}

function updateVehiclePosition(position) {
  const { latitude, longitude, accuracy, heading, speed } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;

  const nextPosition = {
    latitude,
    longitude,
    timestamp: position.timestamp || Date.now()
  };
  const previousPosition = state.lastVehiclePosition;
  const distance = previousPosition ? calculateDistanceMeters(previousPosition, nextPosition) : 0;

  if (!isReliablePositionUpdate(nextPosition, accuracy, distance, speed)) return false;

  let nextHeading = Number.isFinite(heading) && heading >= 0 ? heading : state.vehicleHeading;
  const bearingDistance = Math.max(5, (Number(accuracy) || 0) * 0.5);
  if ((!Number.isFinite(heading) || heading < 0) && previousPosition && distance >= bearingDistance) {
    nextHeading = calculateBearing(previousPosition, nextPosition);
  }
  state.vehicleHeading = normalizeHeading(nextHeading);

  const measuredSpeed = calculateVehicleSpeed(speed, previousPosition, nextPosition, distance, accuracy);
  const smoothedSpeed = smoothVehicleSpeed(measuredSpeed);
  state.lastVehiclePosition = nextPosition;
  state.currentVehicleSpeed = smoothedSpeed;
  state.lastGpsAccuracy = accuracy;

  const vehicleElement = state.vehicleMarker?.getElement();
  if (vehicleElement) vehicleElement.hidden = false;
  state.vehicleMarker?.setPosition(nextPosition);
  updateAccuracyCircle(nextPosition, accuracy);

  applyVehicleAppearance();
  updateVehicleMarkerRotation();

  el.vehicleSpeed.textContent = smoothedSpeed === null ? "--" : String(Math.round(smoothedSpeed));
  el.gpsAccuracy.textContent = Number.isFinite(accuracy) ? `${Math.round(accuracy)} m` : "-- m";
  el.vehicleHeading.textContent = `ทิศ ${getCompassDirection(state.vehicleHeading)}`;
  renderTrafficInsight(smoothedSpeed, accuracy);
  hideMapState();

  if (state.followVehicle) centerMapOnPosition(nextPosition, previousPosition !== null);
  return true;
}

function isReliablePositionUpdate(nextPosition, accuracy, distance, rawSpeed) {
  if (Date.now() - nextPosition.timestamp > 30_000) return false;
  if (!Number.isFinite(accuracy) || accuracy <= 0 || accuracy > 1000) return false;

  const previous = state.lastVehiclePosition;
  if (!previous || !Number.isFinite(state.lastGpsAccuracy)) return true;
  if (nextPosition.timestamp <= previous.timestamp) return false;

  const elapsedSeconds = (nextPosition.timestamp - previous.timestamp) / 1000;
  const reportedSpeed = Number.isFinite(rawSpeed) && rawSpeed >= 0 ? rawSpeed : 0;
  const expectedTravel = reportedSpeed * Math.max(0, elapsedSeconds);
  const uncertainty = Math.max(35, accuracy + state.lastGpsAccuracy + expectedTravel);

  // Reject a sudden coarse fix when the previous GPS reading was materially better.
  return !(elapsedSeconds < 15 && accuracy > state.lastGpsAccuracy * 2 && distance > uncertainty);
}

function updateAccuracyCircle(position, accuracy) {
  if (!state.accuracyCircle) return;
  const visible = Number.isFinite(accuracy) && accuracy > 12 && accuracy <= 500;
  state.accuracyCircle.setOptions({
    center: { lat: position.latitude, lng: position.longitude },
    radius: visible ? accuracy : 0,
    visible
  });
}

function centerMapOnPosition(position, animate = true) {
  if (!state.map || !position) return;
  const lookAhead = calculateDestinationPoint(position, state.vehicleHeading, 55);
  state.map.moveCamera({
    center: { lat: lookAhead.latitude, lng: lookAhead.longitude },
    zoom: Math.max(17.5, state.map.getZoom() || 17.5),
    heading: state.vehicleHeading,
    tilt: 62
  });
  updateVehicleMarkerRotation();
}

function updateVehicleMarkerRotation() {
  const markerElement = state.vehicleMarker?.getElement()?.querySelector(".vehicle-marker");
  if (!markerElement) return;
  markerElement.style.setProperty("--vehicle-heading", "0deg");
  const compass = el.driveMap.querySelector(".google-navigation-compass");
  if (compass) compass.textContent = getCompassDirection(state.vehicleHeading);
}

function calculateDestinationPoint(position, heading, distanceMeters) {
  const earthRadius = 6371000;
  const angularDistance = distanceMeters / earthRadius;
  const bearing = degreesToRadians(heading);
  const latitude = degreesToRadians(position.latitude);
  const longitude = degreesToRadians(position.longitude);
  const nextLatitude = Math.asin(
    Math.sin(latitude) * Math.cos(angularDistance)
      + Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(bearing)
  );
  const nextLongitude = longitude + Math.atan2(
    Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latitude),
    Math.cos(angularDistance) - Math.sin(latitude) * Math.sin(nextLatitude)
  );
  return {
    latitude: nextLatitude * 180 / Math.PI,
    longitude: nextLongitude * 180 / Math.PI
  };
}

function changeMapRange(multiplier) {
  if (!state.map) return;
  const zoom = state.map.getZoom();
  if (!Number.isFinite(zoom)) return;
  const zoomDelta = multiplier < 1 ? 0.7 : -0.7;
  state.map.setZoom(Math.min(21, Math.max(14, zoom + zoomDelta)));
}

function toggleTrafficLayer() {
  if (!state.trafficLayer || !state.map) return;
  state.trafficVisible = !state.trafficVisible;
  state.trafficLayer.setMap(state.trafficVisible ? state.map : null);
  el.trafficLayerButton.classList.toggle("active", state.trafficVisible);
  el.trafficLayerButton.setAttribute("aria-pressed", String(state.trafficVisible));
  document.querySelector("#trafficLegend")?.classList.toggle("hidden", !state.trafficVisible);
}

async function toggleMapFullscreen() {
  if (!el.mapPanel || !document.fullscreenEnabled) return;
  try {
    if (document.fullscreenElement === el.mapPanel) await document.exitFullscreen();
    else await el.mapPanel.requestFullscreen();
  } catch (error) {
    console.warn("Map fullscreen request failed", error);
  }
}

function updateFullscreenMapButton() {
  const isFullscreen = document.fullscreenElement === el.mapPanel;
  el.fullscreenMapButton.classList.toggle("active", isFullscreen);
  el.fullscreenMapButton.setAttribute("aria-pressed", String(isFullscreen));
  el.fullscreenMapButton.title = isFullscreen ? "ออกจากแผนที่เต็มจอ" : "ขยายแผนที่เต็มจอ";
  window.setTimeout(() => {
    if (state.map && window.google?.maps?.event) google.maps.event.trigger(state.map, "resize");
  }, 80);
}

function enableVehicleFollow() {
  state.followVehicle = true;
  el.followVehicleButton.classList.add("active");
  if (state.lastVehiclePosition) centerMapOnPosition(state.lastVehiclePosition, true);
}

function disableVehicleFollow() {
  state.followVehicle = false;
  el.followVehicleButton.classList.remove("active");
}

function calculateVehicleSpeed(rawSpeed, previous, current, distance, accuracy) {
  let speedKmh = Number.isFinite(rawSpeed) && rawSpeed >= 0 ? rawSpeed * 3.6 : null;

  if (speedKmh === null && previous) {
    const elapsedSeconds = (current.timestamp - previous.timestamp) / 1000;
    if (elapsedSeconds > 0.5 && elapsedSeconds <= 30) {
      speedKmh = (distance / elapsedSeconds) * 3.6;
    }
  }

  if (speedKmh === null || speedKmh < 0 || speedKmh > 240) return null;
  if (speedKmh < 3 && distance < Math.max(3, Number(accuracy) || 0) * 0.25) return 0;
  return speedKmh;
}

function smoothVehicleSpeed(speed) {
  if (speed === null) return state.speedSamples.length
    ? state.speedSamples.reduce((sum, value) => sum + value, 0) / state.speedSamples.length
    : null;

  state.speedSamples.push(speed);
  state.speedSamples = state.speedSamples.slice(-5);
  return state.speedSamples.reduce((sum, value) => sum + value, 0) / state.speedSamples.length;
}

function renderTrafficInsight(speed, accuracy) {
  let status = "รอข้อมูลการเคลื่อนที่";
  let advice = "ระบบจะประเมินการเคลื่อนตัวจาก GPS ของโทรศัพท์";
  let tone = "waiting";

  if (Number.isFinite(accuracy) && accuracy > 80) {
    status = "สัญญาณ GPS ยังไม่แม่นยำ";
    advice = "วางโทรศัพท์ใกล้กระจกหน้าเพื่อรับสัญญาณได้ดีขึ้น";
  } else if (speed !== null && speed < 2) {
    status = "รถหยุดนิ่ง";
    advice = "หากอยู่บนถนน อาจมีการชะลอตัว ค่อย ๆ เว้นระยะจากรถคันหน้า";
    tone = "stopped";
  } else if (speed !== null && speed < 15) {
    status = "กำลังเคลื่อนตัวช้า";
    advice = "รักษาระยะ อย่าเปลี่ยนเลนกะทันหัน และสังเกตรถจักรยานยนต์";
    tone = "slow";
  } else if (speed !== null && speed < 35) {
    status = "การเดินทางชะลอตัว";
    advice = "ขับตามจังหวะการจราจรและเผื่อระยะเบรกให้เพียงพอ";
    tone = "slow";
  } else if (speed !== null) {
    status = "การเคลื่อนตัวคล่องตัว";
    advice = "เส้นทางกำลังไหลลื่น รักษาความเร็วตามกฎหมายและมองทางเป็นหลัก";
    tone = "flowing";
  }

  if (state.lastWeather?.current?.rainProbability >= 70 || isThunderstorm(state.lastWeather?.current?.weatherCode)) {
    advice = "ฝนหรือพายุอาจทำให้ทัศนวิสัยลดลง ลดความเร็วและเพิ่มระยะเบรก";
    tone = "slow";
  }

  el.trafficStatus.textContent = status;
  el.trafficAdvice.textContent = advice;
  el.driveHud.dataset.tone = tone;
}

function calculateDistanceMeters(from, to) {
  const earthRadius = 6371000;
  const lat1 = degreesToRadians(from.latitude);
  const lat2 = degreesToRadians(to.latitude);
  const deltaLat = degreesToRadians(to.latitude - from.latitude);
  const deltaLon = degreesToRadians(to.longitude - from.longitude);
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calculateBearing(from, to) {
  const lat1 = degreesToRadians(from.latitude);
  const lat2 = degreesToRadians(to.latitude);
  const deltaLon = degreesToRadians(to.longitude - from.longitude);
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2)
    - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  return normalizeHeading((Math.atan2(y, x) * 180) / Math.PI);
}

function degreesToRadians(value) {
  return (value * Math.PI) / 180;
}

function normalizeHeading(value) {
  return ((Number(value) || 0) % 360 + 360) % 360;
}

function getCompassDirection(heading) {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round(normalizeHeading(heading) / 45) % directions.length];
}

function showMapState(message) {
  el.mapState.textContent = message;
  el.mapState.classList.remove("hidden");
}

function hideMapState() {
  el.mapState.classList.add("hidden");
}

function updateClock() {
  const now = new Date();
  if (state.settings.mapTheme === "auto") applyMapTheme(now);
  const formattedTime = new Intl.DateTimeFormat("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(now);
  el.clockTime.textContent = formattedTime;
  el.clockDate.textContent = new Intl.DateTimeFormat("th-TH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(now);
}

async function refreshWeather(options = {}) {
  if (state.isRefreshing) return;
  state.isRefreshing = true;
  el.refreshButton.disabled = true;
  showMessage("loading", "กำลังอัปเดตอากาศ", "กำลังอ่านตำแหน่งและดึงข้อมูลล่าสุด");

  try {
    const position = options.forceLocation || !state.lastPosition
      ? await getCurrentPosition()
      : state.lastPosition;
    const acceptedPosition = updateVehiclePosition(position);
    if (acceptedPosition) state.lastPosition = position;
    setGpsAvailable(true);

    if (!navigator.onLine) {
      throw new Error("offline");
    }

    const weatherPosition = acceptedPosition ? position : state.lastPosition || position;
    const weather = await fetchWeatherBundle(weatherPosition.coords.latitude, weatherPosition.coords.longitude);
    state.lastWeather = weather;
    saveWeatherCache(weather);
    renderWeather(weather);
    hideMessage();
  } catch (error) {
    handleWeatherError(error);
  } finally {
    state.isRefreshing = false;
    el.refreshButton.disabled = false;
    updateConnectivityStatus();
  }
}

function getCurrentPosition() {
  if (!("geolocation" in navigator)) {
    return Promise.reject(new Error("geolocation-unavailable"));
  }

  return new Promise((resolve, reject) => {
    let bestPosition = null;
    let settled = false;
    let watchId = null;

    const finish = (position, error) => {
      if (settled) return;
      settled = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      clearTimeout(timeoutId);
      if (position) resolve(position);
      else reject(error);
    };

    const timeoutId = window.setTimeout(() => {
      if (bestPosition) finish(bestPosition);
      else finish(null, new Error("geolocation-timeout"));
    }, 8000);

    watchId = navigator.geolocation.watchPosition((position) => {
      const accuracy = position.coords.accuracy;
      if (!bestPosition || accuracy < bestPosition.coords.accuracy) bestPosition = position;
      if (Number.isFinite(accuracy) && accuracy <= 25) finish(position);
    }, (error) => {
      if (bestPosition) finish(bestPosition);
      else finish(null, error);
    }, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 0
    });
  });
}

async function fetchWeatherBundle(latitude, longitude) {
  const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast");
  weatherUrl.search = new URLSearchParams({
    latitude,
    longitude,
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "precipitation",
      "weather_code",
      "wind_speed_10m"
    ].join(","),
    hourly: "precipitation_probability",
    timezone: "auto",
    forecast_days: "2"
  });

  const [weatherResponse, airResponse] = await Promise.all([
    fetch(weatherUrl),
    state.settings.showAirQuality ? fetchAirQuality(latitude, longitude).catch(() => null) : Promise.resolve(null)
  ]);

  if (!weatherResponse.ok) {
    throw new Error(`weather-api-${weatherResponse.status}`);
  }

  const weatherData = await weatherResponse.json();
  const airData = airResponse ? await airResponse : null;
  const rainProbability = selectCurrentHourlyValue(
    weatherData.hourly?.time,
    weatherData.hourly?.precipitation_probability,
    weatherData.current?.time
  );

  return {
    fetchedAt: new Date().toISOString(),
    timezone: weatherData.timezone,
    location: { latitude, longitude },
    current: {
      temperature: weatherData.current?.temperature_2m,
      apparentTemperature: weatherData.current?.apparent_temperature,
      humidity: weatherData.current?.relative_humidity_2m,
      precipitation: weatherData.current?.precipitation,
      weatherCode: weatherData.current?.weather_code,
      windSpeed: weatherData.current?.wind_speed_10m,
      time: weatherData.current?.time,
      rainProbability
    },
    airQuality: airData
  };
}

async function fetchAirQuality(latitude, longitude) {
  const airUrl = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  airUrl.search = new URLSearchParams({
    latitude,
    longitude,
    current: "pm2_5,us_aqi",
    timezone: "auto"
  });

  const response = await fetch(airUrl);
  if (!response.ok) return null;
  const data = await response.json();
  return {
    pm25: data.current?.pm2_5,
    aqi: data.current?.us_aqi,
    time: data.current?.time
  };
}

function selectCurrentHourlyValue(times = [], values = [], currentTime) {
  if (!times.length || !values.length || !currentTime) return null;
  const currentHour = currentTime.slice(0, 13);
  const exactIndex = times.findIndex((time) => time.slice(0, 13) === currentHour);
  if (exactIndex >= 0) return values[exactIndex];

  // Open-Meteo returns local timestamps when timezone=auto, so nearest local hour is the safest fallback.
  const currentMs = new Date(currentTime).getTime();
  let nearestIndex = 0;
  let smallestDistance = Number.POSITIVE_INFINITY;

  times.forEach((time, index) => {
    const distance = Math.abs(new Date(time).getTime() - currentMs);
    if (distance < smallestDistance) {
      smallestDistance = distance;
      nearestIndex = index;
    }
  });

  return values[nearestIndex] ?? null;
}

function renderWeather(weather) {
  const current = weather.current;
  const condition = getWeatherCondition(current.weatherCode);
  const temp = formatTemperature(current.temperature);
  const feelsLike = formatTemperature(current.apparentTemperature);

  el.currentTemp.textContent = temp.value;
  el.temperatureUnit.textContent = temp.value === "--" ? "" : temp.unit;
  el.feelsLike.textContent = feelsLike.value;
  el.feelsLikeUnit.textContent = feelsLike.value === "--" ? "" : feelsLike.unit;
  el.humidity.textContent = formatNumber(current.humidity, 0);
  el.windSpeed.textContent = formatNumber(current.windSpeed, 0);
  el.precipitation.textContent = formatNumber(current.precipitation, 1);
  el.rainProbability.textContent = formatNumber(current.rainProbability, 0);
  el.rainBar.style.width = `${Math.min(100, Math.max(0, Number(current.rainProbability) || 0))}%`;
  el.weatherIcon.textContent = condition.icon;
  el.weatherCondition.textContent = condition.label;
  el.drivingAdvice.textContent = createDrivingAdvice(current);
  el.advicePanel.dataset.tone = getAdviceTone(current);
  el.lastUpdated.textContent = formatLastUpdated(weather.fetchedAt);

  renderAirQuality(weather.airQuality);
  renderTrafficInsight(state.currentVehicleSpeed, state.lastGpsAccuracy);
  applySettingsVisibility();
}

function renderAirQuality(airQuality) {
  if (!state.settings.showAirQuality) {
    el.pm25.textContent = "--";
    el.aqi.textContent = "--";
    el.aqiStatus.textContent = "ปิดอยู่";
    el.airPanel.dataset.tone = "";
    return;
  }

  if (!airQuality) {
    el.pm25.textContent = "--";
    el.aqi.textContent = "--";
    el.aqiStatus.textContent = "ไม่มีข้อมูล";
    el.airPanel.dataset.tone = "";
    return;
  }

  el.pm25.textContent = formatNumber(airQuality.pm25, 1);
  el.aqi.textContent = formatNumber(airQuality.aqi, 0);
  el.aqiStatus.textContent = getAqiStatus(airQuality.aqi);
  el.airPanel.dataset.tone = getAqiTone(airQuality.aqi);
}

function renderCachedWeather() {
  const cached = loadWeatherCache();
  if (!cached) return;
  state.lastWeather = cached;
  renderWeather(cached);
  showMessage("cached", "แสดงข้อมูลล่าสุดที่บันทึกไว้", "กำลังพยายามอัปเดตข้อมูลใหม่เมื่อเชื่อมต่อได้");
}

function createDrivingAdvice(current) {
  if (!state.settings.showAdvice) return "Driving Advice ถูกปิดไว้ใน Settings";

  const rain = Number(current.rainProbability ?? 0);
  const tempC = Number(current.temperature ?? 0);
  const wind = Number(current.windSpeed ?? 0);

  if (isThunderstorm(current.weatherCode)) {
    return "มีพายุฝน ควรขับช้าลงและเพิ่มระยะเบรก";
  }
  if (rain >= 70) {
    return "โอกาสฝนสูง ถนนอาจลื่น เพิ่มระยะเบรกไว้";
  }
  if (tempC >= 35) {
    return "อากาศร้อนมาก อย่าทิ้งของที่ไวต่อความร้อนไว้ในรถ";
  }
  if (wind >= 38) {
    return "ลมแรงผิดปกติ จับพวงมาลัยให้มั่นคงและระวังรถใหญ่";
  }
  if (rain >= 40) {
    return "อีกไม่นานมีโอกาสฝนตก เตรียมร่มไว้";
  }
  if (tempC >= 32) {
    return "อากาศร้อน แนะนำเปิดแอร์ล่วงหน้าเล็กน้อย";
  }

  return "สภาพอากาศโดยรวมขับได้ปกติ";
}

function getAdviceTone(current) {
  const rain = Number(current.rainProbability ?? 0);
  const temperature = Number(current.temperature ?? 0);
  const wind = Number(current.windSpeed ?? 0);

  if (isThunderstorm(current.weatherCode) || rain >= 70) return "danger";
  if (rain >= 40 || temperature >= 35 || wind >= 38) return "warning";
  return "normal";
}

function handleWeatherError(error) {
  const cached = loadWeatherCache();

  if (error.code === 1) {
    setGpsAvailable(false);
    showMessage(
      "error",
      "ยังไม่ได้อนุญาต Location",
      "เปิดสิทธิ์ Location ให้ browser หรือ PWA นี้ก่อน เพื่อแสดงอากาศตรงตำแหน่งรถ"
    );
    if (cached) renderWeather(cached);
    return;
  }

  if (error.message === "geolocation-unavailable") {
    setGpsAvailable(false);
    showMessage("error", "อุปกรณ์นี้ใช้ GPS ผ่าน browser ไม่ได้", "ยังดูข้อมูลล่าสุดที่บันทึกไว้ได้ถ้ามี cache");
    if (cached) renderWeather(cached);
    return;
  }

  if (cached) {
    renderWeather(cached);
    showMessage("error", "เชื่อมต่อไม่ได้ ใช้ข้อมูลล่าสุดแทน", "Dashboard ยังเปิดได้ แต่ Weather อาจไม่ใช่ข้อมูลล่าสุด");
    return;
  }

  showMessage("error", "โหลดข้อมูลอากาศไม่สำเร็จ", "ตรวจ internet และสิทธิ์ Location แล้วกด Refresh Weather อีกครั้ง");
}

function scheduleAutoRefresh() {
  clearInterval(state.refreshTimer);
  state.refreshTimer = setInterval(refreshWeather, state.settings.refreshInterval);
}

async function requestWakeLock() {
  if (!state.settings.useWakeLock) {
    setWakeStatus("Wake Off", "muted");
    return;
  }

  if (!("wakeLock" in navigator) || document.visibilityState !== "visible") {
    setWakeStatus("Wake --", "muted");
    return;
  }

  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
    setWakeStatus("Wake On", "");
    state.wakeLock.addEventListener("release", () => {
      state.wakeLock = null;
      setWakeStatus("Wake --", "muted");
    });
  } catch {
    setWakeStatus("Wake --", "warning");
  }
}

async function releaseWakeLock() {
  if (state.wakeLock) {
    await state.wakeLock.release();
    state.wakeLock = null;
  }
  setWakeStatus("Wake Off", "muted");
}

function updateConnectivityStatus() {
  const online = navigator.onLine;
  el.onlineStatus.textContent = online ? "Online" : "Offline";
  el.onlineStatus.className = online ? "status-pill" : "status-pill danger";
  el.networkText.textContent = online ? "Online" : "Offline";
}

function setGpsAvailable(isAvailable) {
  el.gpsStatus.textContent = isAvailable ? "GPS available" : "GPS unavailable";
  el.gpsStatus.className = isAvailable ? "status-pill" : "status-pill warning";
  el.gpsText.textContent = isAvailable ? "Available" : "Unavailable";
}

function setWakeStatus(text, tone) {
  el.wakeStatus.textContent = text;
  el.wakeStatus.className = `status-pill ${tone}`.trim();
}

function showMessage(type, title, text) {
  el.messagePanel.className = `message-panel ${type}`;
  el.messageTitle.textContent = title;
  el.messageText.textContent = text;
}

function hideMessage() {
  el.messagePanel.classList.add("hidden");
}

function applySettingsToControls() {
  el.unitSetting.value = state.settings.unit;
  el.refreshIntervalSetting.value = String(state.settings.refreshInterval);
  el.adviceSetting.checked = state.settings.showAdvice;
  el.airQualitySetting.checked = state.settings.showAirQuality;
  el.wakeLockSetting.checked = state.settings.useWakeLock;
  el.vehicleModelSetting.value = getVehicleModel();
  el.vehicleColorSettings.forEach((input) => {
    input.checked = input.value === state.settings.vehicleColor;
  });
  applyMapTheme();
  applyVehicleAppearance();
  applySettingsVisibility();
}

function getVehicleModel() {
  return VEHICLE_MODELS.has(state.settings.vehicleModel)
    ? state.settings.vehicleModel
    : DEFAULT_SETTINGS.vehicleModel;
}

function getVehicleColor() {
  return VEHICLE_COLORS[state.settings.vehicleColor]
    || VEHICLE_COLORS[DEFAULT_SETTINGS.vehicleColor];
}

function ensureVehiclePreviewRenderer() {
  if (state.vehiclePreviewRenderer || !el.vehiclePreview) return;
  state.vehiclePreviewRenderer = createVehicleRenderer(el.vehiclePreview, 280, 118, true);
}

function ensureMapVehicleRenderer() {
  if (state.vehicleRenderer) return;
  const container = state.vehicleMarker?.getElement()?.querySelector(".vehicle-3d-canvas");
  if (!container) return;
  state.vehicleRenderer = createVehicleRenderer(container, 72, 72, false);
}

function createVehicleRenderer(container, width, height, isPreview) {
  if (!window.THREE || !container) return null;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setClearColor(0x000000, 0);
  container.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isPreview ? 30 : 34, width / height, 0.1, 50);
  camera.position.set(isPreview ? 5.8 : 5.2, isPreview ? 4.8 : 6.4, isPreview ? 7.2 : 6.8);
  camera.lookAt(0, 0.7, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x243038, 2.25));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(-4, 8, 6);
  scene.add(keyLight);

  const vehicle = new THREE.Group();
  vehicle.rotation.y = isPreview ? -0.16 : 0;
  scene.add(vehicle);

  return { renderer, scene, camera, vehicle, model: null, color: null, isPreview };
}

function renderVehicleModel(controller, model, color) {
  if (!controller || (controller.model === model && controller.color === color)) return;
  controller.vehicle.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
    else object.material?.dispose();
  });
  controller.vehicle.clear();

  const spec = VEHICLE_SPECS[model] || VEHICLE_SPECS[DEFAULT_SETTINGS.vehicleModel];
  const bodyMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.42 });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x17232d, roughness: 0.08, metalness: 0.42 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.62, metalness: 0.18 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x2d3034, roughness: 0.38, metalness: 0.7 });
  const rimMaterial = new THREE.MeshStandardMaterial({ color: 0xbfc3c7, roughness: 0.2, metalness: 0.9 });
  const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xf3fbff });
  const tailMaterial = new THREE.MeshBasicMaterial({ color: 0xff4f52 });

  addVehicleTrapezoid(controller.vehicle, [spec.width, spec.bodyHeight, spec.length], [0, 0.58, 0], bodyMaterial, 0.92, 0.96);
  addVehicleBox(controller.vehicle, [spec.width * 0.91, spec.bodyHeight * 0.34, spec.length * 0.96], [0, 0.32, 0], darkMaterial);
  addVehicleBox(controller.vehicle, [spec.width * 0.9, 0.14, spec.length * 0.29], [0, 0.91, spec.length * 0.31], bodyMaterial);

  if (spec.type === "pickup") {
    addVehicleTrapezoid(controller.vehicle, [spec.width * 0.91, spec.cabinHeight, spec.cabinLength], [0, 1.02, spec.cabinZ], bodyMaterial, 0.9, 0.94);
    const bedLength = spec.length * 0.34;
    addVehicleBox(controller.vehicle, [spec.width * 0.82, 0.36, bedLength], [0, 0.84, -spec.length * 0.31], darkMaterial);
    addVehicleBox(controller.vehicle, [0.1, 0.52, bedLength], [-spec.width * 0.43, 0.95, -spec.length * 0.31], bodyMaterial);
    addVehicleBox(controller.vehicle, [0.1, 0.52, bedLength], [spec.width * 0.43, 0.95, -spec.length * 0.31], bodyMaterial);
  } else {
    addVehicleTrapezoid(
      controller.vehicle,
      [spec.width * (spec.type === "van" ? 0.94 : 0.84), spec.cabinHeight, spec.cabinLength],
      [0, 0.92 + spec.cabinHeight / 2, spec.cabinZ],
      bodyMaterial,
      spec.type === "van" ? 0.94 : 0.76,
      spec.type === "sport" ? 0.68 : 0.78
    );

    if (spec.type !== "van") {
      addVehicleEllipsoid(
        controller.vehicle,
        [spec.width * 0.49, spec.bodyHeight * 0.54, spec.length * 0.48],
        [0, 0.76, 0],
        bodyMaterial
      );
      addVehicleEllipsoid(
        controller.vehicle,
        [spec.width * 0.39, spec.cabinHeight * 0.62, spec.cabinLength * 0.49],
        [0, 1.12 + spec.cabinHeight * 0.42, spec.cabinZ],
        glassMaterial
      );
    }
  }

  const windowWidth = spec.width * 0.72;
  const windshieldZ = spec.cabinZ + spec.cabinLength / 2 + 0.012;
  addVehicleBox(controller.vehicle, [windowWidth, spec.cabinHeight * 0.48, 0.045], [0, 1.02 + spec.cabinHeight * 0.48, windshieldZ], glassMaterial);
  addVehicleBox(controller.vehicle, [spec.width * 0.74, 0.045, spec.cabinLength * 0.58], [0, 1.31 + spec.cabinHeight * 0.62, spec.cabinZ], glassMaterial);
  addVehicleBox(controller.vehicle, [spec.width * 0.73, spec.cabinHeight * 0.42, 0.045], [0, 1.02 + spec.cabinHeight * 0.45, spec.cabinZ - spec.cabinLength / 2], glassMaterial);

  [-1, 1].forEach((side) => {
    addVehicleBox(controller.vehicle, [0.04, spec.cabinHeight * 0.42, spec.cabinLength * 0.52], [side * spec.width * 0.425, 1.13 + spec.cabinHeight * 0.34, spec.cabinZ], glassMaterial);
    addVehicleBox(controller.vehicle, [0.16, 0.1, 0.3], [side * spec.width * 0.55, 1.18, spec.cabinZ + spec.cabinLength * 0.29], darkMaterial);
  });

  addVehicleBox(controller.vehicle, [spec.width * 0.5, 0.2, 0.055], [0, 0.6, spec.length / 2 + 0.035], darkMaterial);
  addVehicleBox(controller.vehicle, [spec.width * 0.76, 0.1, 0.08], [0, 0.37, spec.length / 2 + 0.05], trimMaterial);
  addVehicleBox(controller.vehicle, [spec.width * 0.72, 0.08, 0.08], [0, 0.38, -spec.length / 2 - 0.05], trimMaterial);

  const wheelZ = spec.length * 0.31;
  [-1, 1].forEach((side) => {
    [-wheelZ, wheelZ].forEach((z) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(spec.wheelRadius, spec.wheelRadius, 0.24, 24), darkMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * (spec.width / 2 + 0.08), 0.42, z);
      controller.vehicle.add(wheel);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(spec.wheelRadius * 0.56, spec.wheelRadius * 0.56, 0.252, 12), rimMaterial);
      rim.rotation.z = Math.PI / 2;
      rim.position.copy(wheel.position);
      controller.vehicle.add(rim);
    });
  });

  [-0.52, 0.52].forEach((side) => {
    addVehicleBox(controller.vehicle, [0.34, 0.18, 0.05], [side * spec.width * 0.55, 0.67, spec.length / 2 + 0.025], lightMaterial);
    addVehicleBox(controller.vehicle, [0.32, 0.16, 0.05], [side * spec.width * 0.55, 0.68, -spec.length / 2 - 0.025], tailMaterial);
  });

  const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(spec.width * 0.7, spec.length * 0.45, 1);
  shadow.position.y = 0.04;
  controller.vehicle.add(shadow);

  const scale = controller.isPreview ? 1.22 : 0.96;
  controller.vehicle.scale.setScalar(scale);
  controller.model = model;
  controller.color = color;
  controller.renderer.render(controller.scene, controller.camera);
}

function addVehicleBox(group, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

function addVehicleEllipsoid(group, scale, position, material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), material);
  mesh.scale.set(...scale);
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

function addVehicleTrapezoid(group, size, position, material, topWidthScale, topLengthScale) {
  const [width, height, length] = size;
  const bottomWidth = width / 2;
  const bottomLength = length / 2;
  const topWidth = bottomWidth * topWidthScale;
  const topLength = bottomLength * topLengthScale;
  const bottomY = -height / 2;
  const topY = height / 2;
  const vertices = new Float32Array([
    -bottomWidth, bottomY, -bottomLength, bottomWidth, bottomY, -bottomLength,
    bottomWidth, bottomY, bottomLength, -bottomWidth, bottomY, bottomLength,
    -topWidth, topY, -topLength, topWidth, topY, -topLength,
    topWidth, topY, topLength, -topWidth, topY, topLength
  ]);
  const indices = [
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5,
    2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

function applyVehicleAppearance() {
  const model = getVehicleModel();
  const color = getVehicleColor();
  if (el.vehicleModelName) el.vehicleModelName.textContent = VEHICLE_SPECS[model].label;
  const mapVehicle = state.vehicleMarker?.getElement()?.querySelector(".vehicle-marker");
  mapVehicle?.style.setProperty("--vehicle-color", color);
  renderVehicleModel(state.vehicleRenderer, model, color);
  renderVehicleModel(state.vehiclePreviewRenderer, model, color);
}

function resolveMapTheme(now = new Date()) {
  let theme = state.settings.mapTheme;
  if (theme === "auto") {
    const hour = now.getHours();
    theme = hour >= 6 && hour < 18 ? "day" : "night";
  }
  return theme === "day" ? "day" : "night";
}

function applyMapTheme(now = new Date()) {
  const theme = resolveMapTheme(now);
  document.documentElement.dataset.mapTheme = theme === "day" ? "day" : "night";
}

function applySettingsVisibility() {
  el.advicePanel.hidden = !state.settings.showAdvice;
  el.airMetrics.forEach((metric) => {
    metric.hidden = !state.settings.showAirQuality;
  });
}

function updateSetting(key, value) {
  state.settings = { ...state.settings, [key]: value };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  applySettingsVisibility();
  if (state.lastWeather) renderWeather(state.lastWeather);
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    const settings = { ...DEFAULT_SETTINGS, ...saved };
    if (!["auto", "day", "night"].includes(settings.mapTheme)) settings.mapTheme = DEFAULT_SETTINGS.mapTheme;
    if (!VEHICLE_MODELS.has(settings.vehicleModel)) settings.vehicleModel = DEFAULT_SETTINGS.vehicleModel;
    if (!VEHICLE_COLORS[settings.vehicleColor]) settings.vehicleColor = DEFAULT_SETTINGS.vehicleColor;
    return settings;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveWeatherCache(weather) {
  localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(weather));
}

function loadWeatherCache() {
  try {
    return JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY));
  } catch {
    return null;
  }
}

function formatTemperature(value) {
  if (!isFiniteValue(value)) return { value: "--", unit: state.settings.unit === "fahrenheit" ? "°F" : "°C" };
  const celsius = Number(value);
  const converted = state.settings.unit === "fahrenheit" ? (celsius * 9) / 5 + 32 : celsius;
  return {
    value: Math.round(converted),
    unit: state.settings.unit === "fahrenheit" ? "°F" : "°C"
  };
}

function formatPercent(value) {
  return isFiniteValue(value) ? `${Math.round(Number(value))}%` : "--";
}

function formatMillimeters(value) {
  return isFiniteValue(value) ? `${Number(value).toFixed(1)} mm` : "--";
}

function formatWind(value) {
  return isFiniteValue(value) ? `${Math.round(Number(value))} km/h` : "--";
}

function formatNumber(value, decimals) {
  return isFiniteValue(value) ? Number(value).toFixed(decimals) : "--";
}

function formatLastUpdated(isoString) {
  if (!isoString) return "--";
  return new Intl.DateTimeFormat("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "numeric",
    month: "short",
    hour12: false
  }).format(new Date(isoString));
}

function getAqiStatus(aqi) {
  const value = Number(aqi);
  if (!isFiniteValue(aqi)) return "ไม่มีข้อมูล";
  if (value <= 50) return "ดี";
  if (value <= 100) return "ปานกลาง";
  if (value <= 150) return "เริ่มมีผลต่อสุขภาพ";
  if (value <= 200) return "ไม่ดี";
  if (value <= 300) return "ไม่ดีมาก";
  return "อันตราย";
}

function getAqiTone(aqi) {
  const value = Number(aqi);
  if (!isFiniteValue(aqi)) return "";
  if (value <= 50) return "good";
  if (value <= 100) return "moderate";
  return "unhealthy";
}

function getWeatherCondition(code) {
  const map = {
    0: ["☀", "ท้องฟ้าแจ่มใส"],
    1: ["🌤", "แดดเป็นส่วนมาก"],
    2: ["⛅", "เมฆบางส่วน"],
    3: ["☁", "เมฆมาก"],
    45: ["🌫", "หมอก"],
    48: ["🌫", "หมอกน้ำแข็ง"],
    51: ["🌦", "ฝนปรอยเบา"],
    53: ["🌦", "ฝนปรอย"],
    55: ["🌧", "ฝนปรอยหนัก"],
    61: ["🌧", "ฝนเบา"],
    63: ["🌧", "ฝนปานกลาง"],
    65: ["🌧", "ฝนหนัก"],
    80: ["🌦", "ฝนเป็นช่วง"],
    81: ["🌧", "ฝนเป็นช่วงปานกลาง"],
    82: ["⛈", "ฝนหนักเป็นช่วง"],
    95: ["⛈", "พายุฝน"],
    96: ["⛈", "พายุฝนกับลูกเห็บ"],
    99: ["⛈", "พายุฝนรุนแรง"]
  };
  const [icon, label] = map[code] || ["--", "ไม่ทราบสภาพอากาศ"];
  return { icon, label };
}

function isThunderstorm(code) {
  return [95, 96, 99].includes(Number(code));
}

function isFiniteValue(value) {
  return value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
}
