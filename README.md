# HVAC Insights Card
Private preview 0.1.0. Copy dist/hvac-insights-card.js to config/www and add /local/hvac-insights-card.js as a dashboard JavaScript module. Choose the integration's Monitor sensor.

```yaml
type: custom:hvac-insights-card
entity: sensor.hvac_insights_dining_room_monitor
```
Run node test.cjs. Fahrenheit display. Hover graph points for values. History covers the last 31 recorded days.