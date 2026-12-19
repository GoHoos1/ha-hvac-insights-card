# HVAC Insights Card
Preview 0.3.0. Install via Home Assistant Marketplace by adding GoHoos1/ha-hvac-insights-card as a custom dashboard repository. Manual alternative: Copy dist/hvac-insights-card.js to config/www and add /local/hvac-insights-card.js as a dashboard JavaScript module. Choose the integration's Monitor sensor.

```yaml
type: custom:hvac-insights-card
entity: sensor.hvac_insights_example_monitor
```
Run node test.cjs. Fahrenheit display. Hover graph points for values. History covers the last 31 recorded days.
Coverage toggles between minutes and qualifying intervals by 5°F band. Health compares fixed, rolling and recent duct splits and shows maintenance events. Requires backend 0.3.0 for these views.

## Environment · experimental
The Environment tab compares completed intervals using outdoor temperature alone and standardized ridge regression with weather. Errors are mean absolute errors on the final quarter of observed dates (minimum two days). Requires at least 24 observations over five days, 16 training and five test intervals. Temperature is bucketed. Rolling exposures precede cycle start, while median weather comes from the cycle itself. This is retrospective, not a forecast. Missing features are imputed using training averages or excluded under 70% coverage. Weights do not establish causation. Existing health alerts are independent.

Use °F or °C sensors, humidity %, solar W/m², rain in/h and wind mph. Weather replay uses the configured lookback separately. Historical zero solar/rain readings can carry forward with recent wind reports. Sun position and sunset timing accumulate live. Wet means positive median rain or positive preceding hourly accumulation. Dark means zero measured irradiance. Frost risk is a humidity and temperature heuristic. Coverage filters show interval counts only. No cloud processing.
