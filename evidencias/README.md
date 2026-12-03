# Evidencias de accesibilidad

| Código | Archivo o ubicación |
| --- | --- |
| A1, C8 | Capturas comparativas de Mapa y Ayuda en los archivos C8 |
| A2–A5, B1–B4, C5–C9 | Informe técnico en output/pdf/ |
| B5, B8 | Captura B8_ajustes_200.png y reporte funcional |
| B6 | Duración, controles, inicio manual y transcripción en B6_audio.json |
| C1 | Reportes brutos de axe y Lighthouse, y datos comparativos en C1_resumen.json |
| C3 | Comprobación parcial del teclado en B8_prueba_funcional.json |
| E3 | Prototipo navegable en prototipo.html |
| E5 | Declaración en la pantalla #declaracion y en el informe |

La base corresponde al commit da12346 y el rediseño a la copia local del proyecto. Los JSON contienen la URL y la fecha de sus comprobaciones. Las capturas C8 comparten el recorrido y la ejecución con el reporte C1.

## Reproducir

1. Extraer el commit base con git archive y ejecutar su web.cjs con BUSETAS_PORT=4176.
2. Ejecutar web.cjs del rediseño con BUSETAS_PORT=4177.
3. Instalar axe-core, lighthouse, chrome-launcher y puppeteer-core en una carpeta temporal de npm.
4. Ejecutar node evidencias/auditar.mjs &lt;carpeta-npm&gt; http://127.0.0.1:4176 http://127.0.0.1:4177. Usar el argumento adicional funcional para repetir solo esa parte.
5. Con reportlab disponible, ejecutar python evidencias/generar_informe.py para actualizar el PDF.

Quedan pendientes la revisión con lector de pantalla, la grabación integral del teclado, las sesiones consentidas con tres participantes, la tercera herramienta exigida, la captura con CCA y el historial de contribuciones y sustentación del equipo. El PDF incluye los guiones y la tabla para registrar las sesiones.
