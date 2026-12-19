# HVAC Insights Card
Preview 0.2.0. Install via Home Assistant Marketplace by adding GoHoos1/ha-hvac-insights-card as a custom dashboard repository. Manual alternative: Copy dist/hvac-insights-card.js to config/www and add /local/hvac-insights-card.js as a dashboard JavaScript module. Choose the integration's Monitor sensor.

```yaml
type: custom:hvac-insights-card
entity: sensor.hvac_insights_example_monitor
```
Run node test.cjs. Fahrenheit display. Hover graph points for values. History covers the last 31 recorded days.
Coverage toggles between minutes and qualifying intervals by 5°F band. Health compares fixed, rolling and recent duct splits and shows maintenance events. Requires backend 0.2.0 for these views.