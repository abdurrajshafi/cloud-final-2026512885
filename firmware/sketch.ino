// SenseCloud S01 - Tomato Greenhouse. ESP32-S3 + DHT22 -> Azure IoT Hub over MQTT.
// One MQTT connection stays open; we reconnect ONLY when it drops.
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <DHT.h>

const char* HUB = "YOUR-HUB-NAME.azure-devices.net";   // <-- change
const char* DEV = "s01-2026512885";
// Paste the real SAS token ONLY inside Wokwi. NEVER commit it to GitHub.
const char* SAS = "PASTE_SAS_TOKEN_HERE";
const unsigned long INTERVAL_MS = 30000;               // card: 30 seconds

DHT dht(15, DHT22);                                    // data pin -> GPIO 15
WiFiClientSecure net;
PubSubClient mqtt(net);
unsigned long lastSend = 0;

void connectMqtt() {
  String user = String(HUB) + "/" + DEV + "/?api-version=2021-04-12";
  while (!mqtt.connected()) {
    Serial.print("MQTT connecting... ");
    if (mqtt.connect(DEV, user.c_str(), SAS)) Serial.println("connected");
    else { Serial.printf("failed rc=%d\n", mqtt.state()); delay(3000); }
  }
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin("Wokwi-GUEST", "", 6);
  while (WiFi.status() != WL_CONNECTED) delay(300);
  net.setInsecure();                 // acceptable for the lab simulator
  mqtt.setServer(HUB, 8883);
  mqtt.setKeepAlive(60);
  mqtt.setBufferSize(512);
  lastSend = millis() - INTERVAL_MS; // send first message right away
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) { WiFi.reconnect(); delay(1000); return; }
  if (!mqtt.connected()) connectMqtt();   // only when the connection dropped
  mqtt.loop();

  if (millis() - lastSend >= INTERVAL_MS) {
    lastSend = millis();
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    if (isnan(t) || isnan(h)) { Serial.println("DHT read failed"); return; }

    char body[160];
    snprintf(body, sizeof(body),
      "{\"deviceId\":\"%s\",\"scenario\":\"S01\",\"temperature\":%.1f,\"humidity\":%.1f}",
      DEV, t, h);

    // %24.ct / %24.ce = $.ct / $.ce system properties:
    // content type application/json, encoding utf-8 (needed by Event Grid body filter)
    String topic = String("devices/") + DEV +
      "/messages/events/%24.ct=application%2Fjson&%24.ce=utf-8";
    bool ok = mqtt.publish(topic.c_str(), body);
    Serial.printf("%s %s\n", ok ? "SENT" : "FAIL", body);
  }
}
