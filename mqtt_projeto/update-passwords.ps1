Write-Host "Atualizando senhas MQTT..." -ForegroundColor Green

docker exec mqtt-broker mosquitto_passwd -b /mosquitto/config/pass react_user senha_segura_react
docker exec mqtt-broker mosquitto_passwd -b /mosquitto/config/pass esp32_user senha_segura_esp32  
docker exec mqtt-broker mosquitto_passwd -b /mosquitto/config/pass api_user senha_segura_api 
docker exec mqtt-broker mosquitto_passwd -b /mosquitto/config/pass middleware_user senha_segura_middleware 
docker exec mqtt-broker mosquitto_passwd -b /mosquitto/config/pass admin senha_admin_forte

Write-Host  "Reiniciando broker..." -ForegroundColor Green
docker restart mqtt-broker

Write-Host "Senhas atualizadas!" -ForegroundColor Green