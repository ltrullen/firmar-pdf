# firmar-pdf

Servicio público, gratuito y libre para firmar archivos PDF:

- con varias firmas escaneadas guardadas en el navegador;
- con firma digital mediante el certificado instalado, usando AutoFirma en España.

Sin cuentas, sin suscripciones y sin subir los documentos a un servidor.

## Estado

Primera versión del editor, todavía en pruebas.

Ya permite abrir un PDF, guardar varias firmas de tampón en el navegador, colocarlas en cualquier página, ajustar su tamaño, descargar el PDF con tampón y firmar con certificado mediante AutoFirma. Las firmas de tampón se pueden exportar e importar como copia de seguridad.

La primera prueba ya ha funcionado en Windows con Chrome y AutoFirma 1.9: la página entregó un PDF a AutoFirma, AutoFirma lo firmó con el certificado de la persona usuaria en formato PAdES y el PDF firmado volvió a la página para descargarlo. El lector de PDF usado en la prueba detectó la firma y confirmó que el documento no había sido modificado después de firmar; la identidad aparecía como desconocida porque ese lector no confiaba en la cadena del certificado en su propia lista, y la hora procedía del reloj del equipo, sin sello de tiempo. La validación posterior en VALIDe, el servicio oficial de la Administración española, fue correcta.

Todavía no es el editor completo ni una aplicación terminada.

Queda un problema práctico importante: la mayoría de destinatarios abrirá el PDF en el lector habitual, y ese lector puede mostrar un aviso amarillo si no confía en el emisor del certificado, aunque la firma sea válida. Hay que investigar cómo hacer la firma lo más amable posible para los lectores habituales: cadena completa de certificados, información de revocación, sello de tiempo y validación a largo plazo (PAdES-LT), además de comprobar el papel de la lista de confianza europea (EUTL) en esos lectores. En la primera prueba, actualizar la EUTL en el lector hizo que el mismo PDF pasara de mostrar el aviso amarillo a abrirse correctamente, así que la firma ya era reconocible; el problema estaba en la copia local desactualizada de la lista de confianza.

## Probarla

Para firmar con certificado necesitas AutoFirma instalado, preferiblemente la versión 1.9 o posterior. Para las firmas de tampón no hace falta.

La aplicación está publicada en GitHub Pages:

<https://ltrullen.github.io/firmar-pdf/>

También puede servirse la carpeta del proyecto con cualquier servidor web estático local. No se recomienda abrir `index.html` directamente como fichero, porque el navegador puede impedir cargar el documento de prueba y AutoFirma espera una página web.

La prueba no configura servidores intermedios de AutoFirma. La comunicación entre la página y AutoFirma debe producirse localmente en el ordenador de la persona usuaria.

## Principios

- Firmar un PDF y nada más.
- Las dos formas de firmar, escaneada y digital, bien a la vista.
- Varias firmas escaneadas guardadas localmente en el navegador.
- El certificado y su clave privada nunca salen del ordenador ni pasan por esta aplicación.
- Código abierto para que cualquiera pueda comprobar lo anterior.
- Sin gasto para la persona usuaria y sin compromiso elevado para quien lo mantiene.
- Mensajes claros y sin asustar: distinguir siempre entre «el documento ha cambiado», «no conozco a quien emitió el certificado» y «la hora no está sellada por una autoridad». Nada de «hay al menos una firma que presenta problemas» cuando el documento está íntegro.

## Licencia

La licencia del código propio se decidirá antes de la primera versión pública. Los componentes de terceros conservan sus propias licencias; véase `THIRD_PARTY.md`.
