import serial
import time

arduino = serial.Serial('COM14', 115200)
time.sleep(2)

arduino.write(b'{"motor1":"on","led1":"on"}\n')