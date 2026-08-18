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
  if (!container) return null;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  container.replaceChildren(canvas);
  return { canvas, context: canvas.getContext("2d"), width, height, pixelRatio, model: null, color: null, isPreview };
}

function renderVehicleModel(controller, model, color) {
  if (!controller || (controller.model === model && controller.color === color)) return;
  const spec = VEHICLE_SPECS[model] || VEHICLE_SPECS[DEFAULT_SETTINGS.vehicleModel];
  const { context, width, height, pixelRatio } = controller;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.save();

  if (controller.isPreview) {
    const scale = Math.min(width / 72, height / 72) * 1.18;
    context.translate(width / 2, height / 2 + 2);
    context.rotate(-0.28);
    context.scale(scale, scale);
    context.translate(-36, -36);
  }

  drawNavigationVehicle(context, spec.type, color);
  context.restore();
  controller.model = model;
  controller.color = color;
}

function drawNavigationVehicle(context, type, color) {
  const widths = { sport: 28, fastback: 31, sedan: 32, hatchback: 34, city: 35, crossover: 36, suv: 38, pickup: 36, van: 40 };
  const bodyWidth = widths[type] || 33;
  const centerX = 36;
  const left = centerX - bodyWidth / 2;
  const right = centerX + bodyWidth / 2;
  const frontY = type === "sport" ? 6 : 7;
  const rearY = type === "city" ? 63 : 66;

  context.save();
  context.shadowColor = "rgba(0,0,0,0.48)";
  context.shadowBlur = 7;
  context.shadowOffsetY = 5;
  context.fillStyle = "rgba(0,0,0,0.34)";
  context.beginPath();
  context.ellipse(centerX, 39, bodyWidth * 0.58, 29, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.fillStyle = "#111317";
  [18, 54].forEach((wheelY) => {
    drawRoundedRect(context, left - 3, wheelY - 7, 5, 14, 2);
    context.fill();
    drawRoundedRect(context, right - 2, wheelY - 7, 5, 14, 2);
    context.fill();
  });

  const bodyGradient = context.createLinearGradient(left, 0, right, 0);
  bodyGradient.addColorStop(0, adjustVehicleColor(color, -36));
  bodyGradient.addColorStop(0.42, color);
  bodyGradient.addColorStop(0.7, adjustVehicleColor(color, 42));
  bodyGradient.addColorStop(1, adjustVehicleColor(color, -24));
  context.fillStyle = bodyGradient;
  context.strokeStyle = "rgba(255,255,255,0.8)";
  context.lineWidth = 1.15;
  context.beginPath();
  context.moveTo(centerX - bodyWidth * 0.25, frontY);
  context.quadraticCurveTo(left + 2, frontY + 5, left, frontY + 15);
  context.lineTo(left, rearY - 8);
  context.quadraticCurveTo(left + 2, rearY, centerX, rearY);
  context.quadraticCurveTo(right - 2, rearY, right, rearY - 8);
  context.lineTo(right, frontY + 15);
  context.quadraticCurveTo(right - 2, frontY + 5, centerX + bodyWidth * 0.25, frontY);
  context.closePath();
  context.fill();
  context.stroke();

  if (type === "pickup") {
    context.fillStyle = "#20262b";
    drawRoundedRect(context, left + 4, 43, bodyWidth - 8, 18, 3);
    context.fill();
    context.strokeStyle = adjustVehicleColor(color, -45);
    context.stroke();
    drawVehicleGlass(context, left + 4, 18, bodyWidth - 8, 21, 4);
  } else if (type === "van") {
    drawVehicleGlass(context, left + 4, 13, bodyWidth - 8, 43, 5);
    context.fillStyle = "rgba(255,255,255,0.2)";
    context.fillRect(left + 5, 33, bodyWidth - 10, 1);
  } else {
    const glassStart = type === "sport" ? 27 : type === "city" ? 20 : 22;
    const glassHeight = type === "sport" ? 24 : type === "hatchback" ? 34 : 31;
    drawVehicleGlass(context, left + 5, glassStart, bodyWidth - 10, glassHeight, 5);
  }

  context.strokeStyle = "rgba(255,255,255,0.36)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(centerX, frontY + 3);
  context.lineTo(centerX, 20);
  context.stroke();

  context.fillStyle = "#f6fbff";
  drawRoundedRect(context, left + 4, frontY + 5, 7, 3, 1.5);
  context.fill();
  drawRoundedRect(context, right - 11, frontY + 5, 7, 3, 1.5);
  context.fill();
  context.fillStyle = "#ff4d55";
  drawRoundedRect(context, left + 4, rearY - 5, 7, 3, 1.5);
  context.fill();
  drawRoundedRect(context, right - 11, rearY - 5, 7, 3, 1.5);
  context.fill();
}

function drawVehicleGlass(context, x, y, width, height, radius) {
  const gradient = context.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, "#0d1820");
  gradient.addColorStop(0.55, "#263b48");
  gradient.addColorStop(1, "#0b1218");
  context.fillStyle = gradient;
  context.strokeStyle = "rgba(205,232,246,0.7)";
  context.lineWidth = 1;
  drawRoundedRect(context, x, y, width, height, radius);
  context.fill();
  context.stroke();
  context.strokeStyle = "rgba(255,255,255,0.18)";
  context.beginPath();
  context.moveTo(x + 3, y + 4);
  context.lineTo(x + width - 5, y + 2);
  context.stroke();
}

function drawRoundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function adjustVehicleColor(hexColor, amount) {
  const value = Number.parseInt(hexColor.slice(1), 16);
  const red = Math.max(0, Math.min(255, (value >> 16) + amount));
  const green = Math.max(0, Math.min(255, ((value >> 8) & 255) + amount));
  const blue = Math.max(0, Math.min(255, (value & 255) + amount));
  return `rgb(${red}, ${green}, ${blue})`;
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
