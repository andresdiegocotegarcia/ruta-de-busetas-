"""Genera el informe técnico a partir de las evidencias disponibles."""
from pathlib import Path
import json
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT.parent / "output" / "pdf" / "Informe-accesibilidad-Busetas-Cucuta.pdf"
APK = ROOT.parent / "output" / "android" / "Busetas-Cucuta-accesible.apk"
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
styles = {
    "title": ParagraphStyle("Title", fontName="Helvetica-Bold", fontSize=28, leading=33, spaceAfter=18, textColor=colors.HexColor("#124333")),
    "heading": ParagraphStyle("Heading", fontName="Helvetica-Bold", fontSize=17, leading=21, spaceBefore=10, spaceAfter=9, textColor=colors.HexColor("#124333")),
    "sub": ParagraphStyle("Sub", fontName="Helvetica-Bold", fontSize=12, leading=15, spaceBefore=11, spaceAfter=6),
    "body": ParagraphStyle("Body", fontName="Helvetica", fontSize=10, leading=14, spaceAfter=8),
    "cell": ParagraphStyle("Cell", fontName="Helvetica", fontSize=8.5, leading=11, alignment=TA_LEFT, splitLongWords=True),
}
story = []


def add(text, style="body"):
    story.append(Paragraph(escape(text), styles[style]))


def grid(headers, rows, widths):
    cells = [[Paragraph("<b>" + escape(value) + "</b>", styles["cell"]) for value in headers]]
    cells.extend([Paragraph(escape(str(value)), styles["cell"]) for value in row] for row in rows)
    table = Table(cells, colWidths=widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#cce8dc")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f3f7f5")]),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("LINEBELOW", (0, 0), (-1, 0), 0.5, colors.HexColor("#67877a")),
    ]))
    story.extend([table, Spacer(1, 10)])


def page(title):
    story.append(PageBreak())
    add(title, "heading")


def source(label, url):
    story.append(Paragraph(f'<link href="{escape(url)}" color="#124333"><u>{escape(label)}</u></link>', styles["body"]))


add("Informe técnico de accesibilidad", "title")
add("Busetas Cúcuta En Vivo", "heading")
add("Evaluación académica y rediseño. 3 de diciembre de 2026.")
add("Integrantes: pendientes de diligenciar con los nombres del equipo.")
add("Aplicación web con HTML, CSS y JavaScript, servida localmente con Node.js. La variante Android usa Java y WebView.")
add("Público: personas que buscan rutas urbanas en Cúcuta, incluidas quienes usan lectores de pantalla, requieren controles amplios o prefieren instrucciones breves. El sistema ofrece recorridos y seguimiento simulado.")
add("Objetivo: WCAG 2.1 nivel AA. Estado de conformidad: evaluación parcial. La versión base del repositorio es da12346.")
source("Aplicación web local", "http://127.0.0.1:4177/")
source("Repositorio Git", "https://github.com/andresdiegocotegarcia/ruta-de-busetas-")
add("El prototipo navegable se entrega como prototipo.html. Los informes y archivos de prueba se organizan por código en evidencias/.")
if APK.exists():
    add("APK de prueba actualizado: output/android/Busetas-Cucuta-accesible.apk. Firmado con una clave de depuración. Falta comprobarlo en un dispositivo con TalkBack.")
else:
    add("El APK original del repositorio antecede al rediseño. La compilación de prueba actualizada está pendiente.")
add("Uso de IA: Codex apoyó la implementación, preparación de scripts de auditoría y redacción del informe. El equipo debe revisar los resultados, sustentar sus decisiones y registrar la autoría real de sus aportes.")

page("A. Fundamentación y marco normativo")
add("A1. El mapa visual original permitía ubicar una buseta rápidamente con el ratón. Su conveniencia visual coexistía con una barrera para quien necesita localizar el próximo paradero sin interpretar coordenadas. El rediseño ofrece un selector y una ficha textual. Las capturas C8_antes_mapa y C8_despues_mapa muestran ambas versiones.")
add("A2 y C7. Inventario y trazabilidad de barreras", "sub")
grid(["Hallazgo y tipo", "WCAG", "Severidad", "Cambio y comprobación"],
     [
         ("01. Paradas dispersas en el mapa. Sensorial.", "1.3.1", "Alta", "Lista ordenada. Rutas en texto."),
         ("02. Estado de la buseta ligado al mapa. Sensorial.", "1.3.1", "Alta", "Selector y ficha con próximo paradero. Prueba funcional B8."),
         ("03. Texto con tamaños rígidos. Sensorial.", "1.4.4", "Alta", "Unidades relativas y selector hasta 200 %. B8."),
         ("04. Desbordamiento con ampliación. Motora.", "1.4.10", "Alta", "Controles flexibles y formularios de una columna. B8."),
         ("05. Identificador de ruta con bajo contraste. Sensorial.", "1.4.3", "Alta", "Insignias claras con texto oscuro. C5."),
         ("06. Salida del foco poco clara. Motora.", "2.4.3", "Alta", "Foco en encabezado o búsqueda. Verificar recorrido completo."),
         ("07. Puntos pequeños en el mapa. Motora.", "2.5.8*", "Media", "Mínimo de 28 px y selector alternativo. Verificar solapamientos."),
         ("08. Movimiento por defecto. Cognitiva.", "2.2.2", "Alta", "Pausa y preferencia persistente. B8."),
         ("09. Actualización de resultados extensa. Sensorial.", "4.1.3", "Media", "Anuncio breve del total. Falta validar con lector."),
         ("10. Voz sin transcripción equivalente. Sensorial.", "1.2.1", "Alta", "Audio local y transcripción literal. Verificar reproducción."),
         ("11. Crear cuenta para consultar. Cognitiva.", "3.3.2**", "Media", "Acceso público y nombre visible del campo. B8."),
     ], [150, 43, 58, 247])
add("Los cambios están en el árbol de trabajo sobre da12346. Identificadores de commits del equipo pendientes. *Referencia complementaria WCAG 2.2. **Criterio relacionado con el etiquetado, sin inferir que exigir una cuenta infrinja por sí solo WCAG.")
add("A5. La Resolución 1519 exige WCAG 2.1 AA en los portales y sedes de los sujetos obligados. Se usa como referencia colombiana del ejercicio. La NTC 5854 se consultó a través de la descripción institucional de MinTIC. Las leyes 1346 y 1618 y el Decreto 1079 aportan el contexto sobre información, movilidad y transporte.")

page("A y B. Diseño centrado en las personas")
add("A3. Las hipótesis de personas orientaron tres decisiones: ofrecer un recorrido textual junto al mapa; permitir buscar y ver rutas sin registro; y dejar los ajustes de lectura y movimiento disponibles desde el acceso. El prototipo permite recorrer Buscar, Rutas, Seguimiento y Accesibilidad para contrastar estas hipótesis.")
grid(["Principio (A4)", "Ejemplo del producto", "Criterio"],
     [("Perceptible", "Guía de voz con transcripción literal.", "1.2.1"),
      ("Operable", "Controles nativos, foco visible y enlace para saltar al contenido.", "2.1.1 / 2.4.7"),
      ("Comprensible", "Etiqueta de destino y respuesta cuando no hay resultados.", "3.3.2"),
      ("Robusto", "Selector nativo y estado de los botones de ajustes.", "4.1.2")],
     [103, 292, 103])
add("B1 a B3. Fichas, empatía, escenarios y vínculo con el prototipo", "sub")
grid(["Persona hipotética", "Piensa, siente, hace y necesita", "Escenarios medibles y vista"],
     [
         ("Laura. Discapacidad visual. Usa NVDA en Windows y consulta desde casa.",
          "Piensa en la siguiente parada y evita depender del dibujo. Recorre títulos con el lector. Necesita texto estable.",
          "Localizar la ruta de Terminal en Buscar e identificar dos paradas en Rutas. Abrir Seguimiento y decir la próxima parada en voz alta."),
         ("Mateo. Movilidad fina reducida. Usa teclado en portátil durante el viaje.",
          "Le cuesta pulsar puntos pequeños. Prefiere permanecer en el teclado. Necesita foco visible y un selector amplio.",
          "Abrir Seguimiento desde Buscar sin ratón. Pausar y reanudar con teclado y reconocer el estado."),
         ("Andrea. Discapacidad cognitiva. Usa móvil y reduce las distracciones.",
          "Busca una instrucción a la vez y se desorienta con movimiento. Necesita palabras breves y control de la animación.",
          "Consultar sin registro desde Inicio. En Accesibilidad, activar reducción de movimiento y comprobar que el mapa inicia en pausa."),
     ], [118, 170, 210])
add("B4. Simplicidad: acceso como visitante. Consistencia: navegación con el mismo nombre de cada pantalla. Retroalimentación: conteo de resultados. Control: pausa y restablecimiento. Prevención: etiquetas visibles y validación nativa del acceso.")
add("B5 a B8. Letra hasta 200 %, alto contraste, pausa, icono decorativo con alternativa vacía y estado de ruta expresado en texto. La guía incluye audio con controles nativos, arranque manual y transcripción. El contenido usa botones y selectores con nombre visible y sin cuenta para el recorrido público.")

page("C. Evaluación automatizada y manual")
summary_file = ROOT / "C1_resumen.json"
if summary_file.exists():
    summary = json.loads(summary_file.read_text(encoding="utf-8"))
    grid(["Versión", "Vista", "Reglas con infracciones axe", "Lighthouse"],
         [(row["phase"], row["screen"], ", ".join(f'{item["id"]} ({item["count"]})' for item in row["axe"]) or "0 en el alcance ejecutado", row["lighthouse"])
          for row in summary], [90, 70, 266, 72])
    add("Método C1. Chrome en modo headless, viewport 1024 × 768 para axe, sesión ficticia equivalente en ambas versiones. Base en localhost:4176 y rediseño en localhost:4177. Los JSON conservan URL, fecha y versión. Faltan una tercera herramienta admitida y la evaluación de todos los estados.")
    if any(row["phase"] == "despues" and row["screen"] == "mapa" and row["lighthouse"] < 100 for row in summary):
        add("En el mapa, Lighthouse todavía detectó puntos visuales que se solapan y limitan el área de clic. El selector y la lista de paradas son las alternativas disponibles. Se conserva el reporte del hallazgo.")
else:
    add("C1. Los resultados de las herramientas se incorporarán desde C1_resumen.json. Protocolo: comparar Mapa, Buscar y Ayuda con el mismo estado de cuenta y registrar reglas, nodos, puntuaciones, fecha y URL.")
if (ROOT / "B8_prueba_funcional.json").exists():
    add("B8 / C3 parcial. El script verificó persistencia de las tres preferencias, siete pantallas públicas sin desbordamiento horizontal a 320 px con letra al 200 %, búsqueda y entrada al mapa con teclado, próximo paradero textual y restablecimiento.")
else:
    add("B8 / C3. La comprobación de letra al 200 %, persistencia, reflujo y recorrido de teclado está pendiente de confirmar con un reporte funcional completo.")
add("C2. Tres comprobaciones que requieren juicio manual", "sub")
add("Confirmar si el orden de foco lleva de un resultado a su encabezado; decidir si el texto de la ficha equivale a los datos del mapa; comprobar que la transcripción coincide con lo que se oye. Las reglas automáticas pueden detectar parte de la estructura, pero estas comprobaciones requieren recorridos y evidencia manual. Pendiente registrar hallazgos independientes reproducidos.")
add("C3 y C4. Protocolo manual", "sub")
add("Desde Acceso, recorrer con Tab y Mayús+Tab en ambos sentidos. Activar con Enter o Espacio según el control. Probar Esc en el selector abierto y verificar que el foco regresa al selector. Registrar orden, foco visible y ausencia de trampas (2.1.1, 2.1.2, 2.4.3, 2.4.7).")
add("Con NVDA o TalkBack, buscar Terminal y abrir su recorrido, luego activar y restaurar ajustes de accesibilidad. Registrar encabezado, región principal, nombre del campo, conteo, estado activado y texto del próximo paradero. Está pendiente una prueba con lector real y la grabación del recorrido íntegro.")

page("C5. Cálculo de contraste")
add("Cada canal sRGB se normaliza dividiéndolo entre 255. Si c ≤ 0,04045, se usa c/12,92. En otro caso se usa ((c + 0,055)/1,055)^2,4. L = 0,2126R + 0,7152G + 0,0722B. Razón = (L más clara + 0,05)/(L más oscura + 0,05).")


def color_components(hex_value):
    chans = [int(hex_value[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in chans]
    return linear, sum(weight * value for weight, value in zip((0.2126, 0.7152, 0.0722), linear))


pairs = [("Texto normal principal", "fbfbfc", "0e1319", 4.5),
         ("Texto normal secundario", "a4aebd", "161b22", 4.5),
         ("Encabezado con letra al 200 %", "fbfbfc", "161b22", 3),
         ("Borde de campo de búsqueda", "a4aebd", "0e1319", 3)]
for name, fg, bg, cutoff in pairs:
    fg_channels, fg_l = color_components(fg)
    bg_channels, bg_l = color_components(bg)
    f, b = sorted([fg_l, bg_l], reverse=True)
    add(name, "sub")
    add(f"#{fg.upper()} sobre #{bg.upper()}. Canales lineales (R, G, B): "
        f"{', '.join(f'{value:.5f}' for value in fg_channels)} y "
        f"{', '.join(f'{value:.5f}' for value in bg_channels)}. "
        f"({f:.5f} + 0,05) / ({b:.5f} + 0,05) = {(f + 0.05) / (b + 0.05):.2f}:1. "
        f"Umbral AA del par: {cutoff}:1.")
add("El cálculo se generó a partir de los colores CSS. Queda pendiente la captura con Colour Contrast Analyser solicitada en la lista.")

page("C6, C8 y C9. Pruebas, rediseño y ética")
add("C6. Protocolo con participantes", "sub")
add("Invitar al menos a tres personas con formas distintas de interactuar. Usar las seis tareas de los escenarios sin explicar de antemano dónde están los controles. Permitir su tecnología de apoyo habitual. Registrar resultado (éxito autónomo, con ayuda o incompleto), segundos, errores, satisfacción de 1 a 5 y observaciones.")
add("Consentimiento sugerido: participas de manera voluntaria en una prueba de la aplicación. Puedes detenerte o retirar tus datos. Usaremos un código, evitaremos datos personales y pediremos permiso por separado antes de grabar. Tu participación y tus resultados no afectan tu calificación ni acceso a servicios.")
grid(["Código", "Tarea y tecnología", "Éxito/tiempo/errores", "Satisfacción y observación"],
     [("P1", "Pendiente", "Sin datos", "Sin datos"), ("P2", "Pendiente", "Sin datos", "Sin datos"),
      ("P3", "Pendiente", "Sin datos", "Sin datos")], [62, 138, 142, 156])
add("C8. Las pantallas seleccionadas para comparar son Mapa y Ayuda. En Mapa, verificar la ficha textual y la pausa. En Ayuda, abrir el reproductor y cambiar la letra hasta 200 %. Revisar las capturas identificadas con C8 y contrastar con los archivos de auditoría C1 cuando estén disponibles.")
add("C9. Reflexión ética y social", "sub")
add("Un error visual en una tarjeta puede ser una molestia para unas personas y dejar a otras fuera del recorrido completo. Si el único indicador de la parada es una marca sobre coordenadas, una persona que usa lector de pantalla depende de ayuda para saber cuándo prepararse. La ficha textual reduce esa dependencia. Su utilidad real depende de que el paradero, el sentido y la llegada reflejen datos confiables.")
add("El seguimiento simulado y la falta de verificación física importan especialmente cuando una persona necesita rampa, espacio interior o avisos de parada. El producto muestra que esa accesibilidad está por confirmar. La declaración limita el alcance a la web local evaluada y registra la meta AA sin convertir un puntaje automático en prueba de conformidad.")
add("Una muestra de tres personas puede revelar barreras, pero ofrece evidencia únicamente de los recorridos, dispositivos y tecnologías registrados. Se deben incluir las dificultades y las ayudas observadas, obtener consentimiento y evitar pedir diagnósticos, contraseñas o datos de ubicación. Antes de difundir una grabación, revisar que el permiso cubra su audiencia.")

page("E5. Declaración de accesibilidad")
add("Busetas Cúcuta En Vivo es una aplicación académica para consultar rutas y paraderos simulados. Esta declaración describe la versión web local revisada el 3 de diciembre de 2026.")
add("Meta y alcance", "sub")
add("La meta del proyecto es WCAG 2.1 nivel AA. La conformidad completa está pendiente de evaluación. La accesibilidad física de las busetas y los paraderos requiere confirmación del operador.")
add("Opciones disponibles", "sub")
add("La consulta pública ofrece recorridos en texto, guía con lectura en voz alta y transcripción, ajustes del tamaño de letra y contraste, pausa del seguimiento y navegación con teclado.")
add("Evaluación pendiente", "sub")
add("Se requieren pruebas con personas usuarias y tecnologías de apoyo en los flujos completos, además de revisar la versión Android en un dispositivo.")
add("Comunicar una barrera", "sub")
add("Indica la pantalla, lo que querías hacer y qué ocurrió. Evita incluir contraseñas o datos personales.")
source("Incidencias del repositorio de Busetas Cúcuta", "https://github.com/andresdiegocotegarcia/ruta-de-busetas-/issues")
source("Declaración dentro de la aplicación", "http://127.0.0.1:4177/#declaracion")

page("Referencias y conclusión")
add("El rediseño permite consultar información pública en texto, adaptar la lectura y controlar el movimiento. La evaluación final debe cubrir los procesos completos, las tecnologías de apoyo, los dispositivos y la experiencia de participantes reales. El equipo debe aportar su historial de trabajo y sustentar los ítems del examen.")
add("Fuentes consultadas el 3 de diciembre de 2026", "sub")
source("World Wide Web Consortium. (2025). Web Content Accessibility Guidelines (WCAG) 2.1.", "https://www.w3.org/TR/WCAG21/")
source("Ministerio de Tecnologías de la Información y las Comunicaciones. (2020). Resolución 1519 de 2020, Anexo 1.", "https://normograma.mintic.gov.co/mintic/compilacion/docs/resolucion_mintic_1519_2020.htm")
source("Ministerio de Tecnologías de la Información y las Comunicaciones. (s. f.). Preguntas frecuentes de Gobierno Digital. Referencia a la NTC 5854.", "https://gobiernodigital.mintic.gov.co/portal/Secciones/Preguntas-Frecuentes/")
source("Congreso de Colombia. (2009). Ley 1346 de 2009.", "https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=37150")
source("Congreso de Colombia. (2013). Ley Estatutaria 1618 de 2013.", "https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=52081")
source("Presidencia de la República de Colombia. (2015). Decreto 1079 de 2015.", "https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=77889")
add("Anexos", "sub")
add("B1 y B2: fichas y escenarios en la sección de diseño. C5: cálculo de contraste en su sección. C6: guion y plantilla en la sección de pruebas. C1 y C8: archivos exportados y capturas con sus códigos bajo evidencias/.")


def footer(canvas, doc):
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#41564d"))
    canvas.drawString(48, 32, "Busetas Cúcuta En Vivo  /  Evaluación de accesibilidad")
    canvas.drawRightString(564, 32, str(doc.page))


SimpleDocTemplate(str(OUTPUT), pagesize=(612, 792), leftMargin=48, rightMargin=48,
                  topMargin=48, bottomMargin=49, title="Informe técnico de accesibilidad",
                  author="Proyecto Busetas Cúcuta").build(story, onFirstPage=footer, onLaterPages=footer)
print(OUTPUT)
