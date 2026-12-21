@echo off
rem Inicia o Portal de Vagas e grava a saida em logs\portal.log
cd /d C:\portal-vagas
"C:\Program Files\nodejs\node.exe" server\app.js >> logs\portal.log 2>&1
