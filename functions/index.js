const { onObjectFinalized } = require("firebase-functions/v2/storage");
const admin = require("firebase-admin");
const ffmpegPath = require("@ffmpeg-installer/ffmpeg").path;
const ffmpeg = require("fluent-ffmpeg");
const path = require("path");
const os = require("os");
const fs = require("fs");

admin.initializeApp();
ffmpeg.setFfmpegPath(ffmpegPath);

exports.processVideoToHLS = onObjectFinalized({ 
    region: "us-east1", 
    cpu: 2, 
    memory: "2GiB",
    timeoutSeconds: 300 
}, async (event) => {
    const filePath = event.data.name; 
    const bucket = admin.storage().bucket(event.data.bucket);
    const fileName = path.basename(filePath);
    const tempFilePath = path.join(os.tmpdir(), fileName);
    const outputDir = path.join(os.tmpdir(), `hls_${Date.now()}`);

    // 1. FILTRO DE SEGURIDAD
    const isInCorrectFolder = filePath.includes("hls_lab/");
    const isVideo = filePath.toLowerCase().endsWith(".mp4");
    const isAlreadyProcessed = fileName.startsWith("hls_"); 

    if (!isInCorrectFolder || !isVideo || isAlreadyProcessed) {
        return null;
    }

    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    try {
        console.log(`🔎 Iniciando proceso para: ${fileName}`);
        
        // 2. DESCARGA
        await bucket.file(filePath).download({ destination: tempFilePath });

        // 3. CONVERSIÓN HLS
        console.log("⚙️ Triturando video a formato HLS...");
        await new Promise((resolve, reject) => {
            ffmpeg(tempFilePath)
                .outputOptions([
                    "-profile:v baseline",
                    "-level 3.0",
                    "-start_number 0",
                    "-hls_time 6",
                    "-hls_list_size 0",
                    "-f hls"
                ])
                .output(path.join(outputDir, "index.m3u8"))
                .on("end", resolve)
                .on("error", reject)
                .run();
        });

        // 4. SUBIDA AL STORAGE
        const files = fs.readdirSync(outputDir);
        const folderName = `hls_${path.parse(fileName).name}`;
        
        const uploadPromises = files.map(file => {
            const destination = `hls_lab/${folderName}/${file}`;
            return bucket.upload(path.join(outputDir, file), {
                destination,
                metadata: { 
                    contentType: file.endsWith(".m3u8") ? "application/x-mpegURL" : "video/MP2T",
                    cacheControl: 'public, max-age=3600'
                }
            });
        });

        await Promise.all(uploadPromises);
        console.log(`✅ Carpeta HLS subida: ${folderName}`);

        // 5. ACTUALIZAR FIRESTORE (Lógica Detective)
        const db = admin.firestore();
        const videoIdPart = fileName.split('.')[0]; // El nombre sin el .mp4
        
        console.log(`🕵️ Buscando documento que coincida con: ${videoIdPart}`);
        const snapshot = await db.collection("historias_hls").get();
        
        let actualizado = false;
        const updatePromises = [];

        snapshot.forEach(doc => {
            const data = doc.data();
            // Verificamos si la URL guardada contiene el nombre de nuestro archivo
            if (data.url && data.url.includes(videoIdPart)) {
                console.log(`📌 Match encontrado en documento: ${doc.id}`);
                updatePromises.push(
                    doc.ref.update({ 
                        tipo: "hls_ready",
                        hls_path: `hls_lab/${folderName}/index.m3u8`,
                        procesado_en: admin.firestore.FieldValue.serverTimestamp()
                    })
                );
                actualizado = true;
            }
        });

        if (actualizado) {
            await Promise.all(updatePromises);
            console.log("📱 Firestore actualizado: El video ya está listo para la app.");
        } else {
            console.log(`⚠️ No se encontró ningún documento en historias_hls que contenga: ${videoIdPart}`);
        }

        // 6. LIMPIEZA
        if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
        files.forEach(file => fs.unlinkSync(path.join(outputDir, file)));
        fs.rmdirSync(outputDir);

        console.log(`🎉 ¡PROCESO COMPLETADO CON ÉXITO!`);

    } catch (error) {
        console.error("❌ ERROR CRÍTICO:", error);
    }
});