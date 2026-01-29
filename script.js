import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
    import { getDatabase, ref, onValue, update, remove, get } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

    const firebaseConfig = {
        apiKey: "AIzaSyAP4tVbyzcFWfPzw8fbetWShqxPBC1AT5Q",
        authDomain: "wkwkwk-7e5f0.firebaseapp.com",
        databaseURL: "https://wkwkwk-7e5f0-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: "wkwkwk-7e5f0",
        storageBucket: "wkwkwk-7e5f0.firebasestorage.app",
        messagingSenderId: "589564116876",
        appId: "1:589564116876:web:301e5bdb516c566f2b20a9"
    };

    const app = initializeApp(firebaseConfig);
    const db = getDatabase(app);

    const WB_ORDER = "https://discord.com/api/webhooks/1466307772328050871/j81nyOI6ZEL7srZaMlso0k7eQTQegFfoG8_sVOrza_kAKYvYG8tfINdwsAG3TYqfC3QJ";
    const WB_TESTI = "https://discord.com/api/webhooks/1466340983729029180/QWwL1tzY8WdtVfNhTvw1JTOtUoDZItATxjJwQiHrcNHi6LQBi8j_HB20HsN0zGZj5daJ";

    let lastCount = -1;

    onValue(ref(db, "orders"), (snap) => {
        const list = document.getElementById("orderList");
        let currentCount = 0;
        let html = "";
        snap.forEach((child) => {
            const d = child.val();
            if (d.status === "pending") {
                currentCount++;
                html += `
                    <div class="card">
                        <h3 style="margin:0; font-size:20px">${d.cust}</h3>
                        <span style="font-size:12px; color:#94a3b8; font-weight:600">${d.time}</span>
                        <table class="info-table">
                            <tr><td>No. WhatsApp</td><td><span class="badge-wa">${d.wa || '-'}</span></td></tr>
                            <tr><td>Platform</td><td>${d.platform}</td></tr>
                            <tr><td>Layanan</td><td>${d.layanan}</td></tr>
                            <tr><td>Jumlah</td><td>${d.qty}</td></tr>
                        </table>
                        <img src="${d.bukti}" class="image-preview" onclick="window.open('${d.bukti}')">
                        <div class="btn-group">
                            <button class="btn-acc" onclick="handleConfirm('${child.key}')">KONFIRMASI KE DISCORD</button>
                            <button class="btn-del" onclick="handleRemove('${child.key}')"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </div>
                `;
            }
        });
        list.innerHTML = html || "<p style='grid-column:1/-1; text-align:center; opacity:0.5; margin-top:50px'>Menunggu pesanan baru...</p>";
        document.getElementById("orderCount").innerText = currentCount + " Pesanan Masuk";
        if (lastCount !== -1 && currentCount > lastCount) document.getElementById("notif-sound").play().catch(()=>{});
        lastCount = currentCount;
    });

    window.handleConfirm = async (id) => {
        if(!confirm("Kirim arsip & testimoni ke Discord?")) return;
        const target = ref(db, "orders/" + id);
        try {
            const snap = await get(target);
            const d = snap.val();

            // 1. DISCORD TESTI (FORMAT PERSIS PERMINTAAN)
            await fetch(WB_TESTI, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    content: "⭐ **TESTIMONI RAFFGEMES**",
                    embeds: [{
                        description: "Terima kasih sudah order! Layanan kami dijamin amanah. \n\n⚠️ **PENTING:** Jangan private akun selama proses agar sistem lancar!",
                        color: 16761095,
                        fields: [
                            { name: "👤 Customer", value: `>>> ${d.cust}`, inline: true },
                            { name: "🎁 Item", value: `>>> ${d.qty} ${d.layanan}`, inline: true },
                            { name: "🚀 Estimasi", value: ">>> 1 x 24 Jam (Max)", inline: false },
                            { name: "✅ Status", value: ">>> SUCCESS / PROCESSED", inline: false },
                            { name: "📱 Order lagi via WA", value: ">>> 08XXXXXXXXXX", inline: false }
                        ]
                    }]
                })
            });

            // 2. DISCORD ORDER (FORMAT LENGKAP + NO WA)
            const blob = await fetch(d.bukti).then(res => res.blob());
            const formData = new FormData();
            formData.append('file', blob, 'bukti.png');
            formData.append('payload_json', JSON.stringify({
                content: "🔔 **ARSIP ORDERAN BARU**",
                embeds: [{
                    title: "📑 FORMULIR ORDER - RAFFGEMES",
                    color: 5793266,
                    fields: [
                        { name: "🕒 Waktu", value: `>>> ${d.time}`, inline: false },
                        { name: "👤 Customer", value: `>>> ${d.cust}`, inline: true },
                        { name: "📞 No. WA", value: `>>> ${d.wa || '-'}`, inline: true },
                        { name: "📱 Platform", value: `>>> ${d.platform}`, inline: true },
                        { name: "📋 Detail", value: `>>> Layanan: ${d.layanan}\n>>> Qty: ${d.qty}`, inline: false },
                        { name: "🔗 Link", value: `${d.link}`, inline: false },
                        { name: "📝 Catatan", value: `>>> ${d.tambahan || '-'}`, inline: false }
                    ],
                    image: { url: 'attachment://bukti.png' },
                    footer: { text: "Form Otomatis RaffGemes" }
                }]
            }));
            await fetch(WB_ORDER, { method: "POST", body: formData });

            // Animasi Berhasil
            document.getElementById("success-overlay").style.display = "flex";
            setTimeout(async () => {
                document.getElementById("success-overlay").style.display = "none";
                await update(target, { status: "done" });
            }, 2000);

        } catch (e) { alert("Error: " + e.message); }
    };

    window.handleRemove = async (id) => {
        if(confirm("Hapus data?")) await remove(ref(db, "orders/" + id));
    };
