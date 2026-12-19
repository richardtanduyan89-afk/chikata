function drawVideoCover(
    ctx: CanvasRenderingContext2D,
    video: HTMLVideoElement,
    x: number,
    y: number,
    width: number,
    height: number,
    mirror = false,
): void {
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    if (!vw || !vh) {
        ctx.fillStyle = '#18221D';
        ctx.fillRect(x, y, width, height);
        return;
    }

    const videoRatio = vw / vh;
    const targetRatio = width / height;

    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;

    if (videoRatio > targetRatio) {
        sw = vh * targetRatio;
        sx = (vw - sw) / 2;
    } else {
        sh = vw / targetRatio;
        sy = (vh - sh) / 2;
    }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 20);
    ctx.clip();

    if (mirror) {
        ctx.translate(x + width, y);
        ctx.scale(-1, 1);
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
    } else {
        ctx.drawImage(video, sx, sy, sw, sh, x, y, width, height);
    }

    ctx.restore();
}

export function captureDuoSelfie(
    remoteVideo: HTMLVideoElement,
    localVideo: HTMLVideoElement,
    partnerNickname: string,
): string | null {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 760;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        return null;
    }

    // Orchard green background
    ctx.fillStyle = '#0F7A4D';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle cream dots
    ctx.fillStyle = 'rgba(255, 253, 245, 0.16)';
    for (let x = 20; x < canvas.width; x += 28) {
        for (let y = 20; y < canvas.height; y += 28) {
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Hard shadow behind Polaroid card
    ctx.fillStyle = '#1A1D1A';
    ctx.beginPath();
    ctx.roundRect(48, 48, 1112, 672, 32);
    ctx.fill();

    // Cream cartoon-paper Polaroid card
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#1A1D1A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(40, 40, 1112, 672, 32);
    ctx.fill();
    ctx.stroke();

    // Two 50/50 photo frames
    const frameY = 76;
    const frameW = 508;
    const frameH = 520;
    const leftX = 76;
    const rightX = 608;

    drawVideoCover(ctx, remoteVideo, leftX, frameY, frameW, frameH, false);
    drawVideoCover(ctx, localVideo, rightX, frameY, frameW, frameH, true);

    // Crisp cartoon ink borders around both photos
    ctx.strokeStyle = '#1A1D1A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(leftX, frameY, frameW, frameH, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(rightX, frameY, frameW, frameH, 20);
    ctx.stroke();

    // Name tags on photo corners
    const drawTag = (text: string, x: number, y: number, bg: string) => {
        ctx.font = '800 18px system-ui, -apple-system, sans-serif';
        const metrics = ctx.measureText(text.toUpperCase());
        const padX = 16;
        const w = Math.min(220, metrics.width + padX * 2);
        const h = 36;

        ctx.fillStyle = '#1A1D1A';
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, w, h, 10);
        ctx.fill();

        ctx.fillStyle = bg;
        ctx.strokeStyle = '#1A1D1A';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1A1D1A';
        ctx.textBaseline = 'middle';
        ctx.fillText(text.toUpperCase().slice(0, 16), x + padX, y + h / 2 + 1);
    };

    drawTag(partnerNickname, leftX + 16, frameY + 16, '#FFD6E8');
    drawTag('YOU', rightX + 16, frameY + 16, '#FBE37A');

    // Polaroid footer strip
    ctx.fillStyle = '#1A1D1A';
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHIKATA', leftX, 654);

    // Website link pill badge beside CHIKATA
    const siteUrl = 'chikata.onrender.com';
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    const urlMetrics = ctx.measureText(siteUrl);
    const pillX = leftX + 158;
    const pillH = 34;
    const pillY = 654 - pillH / 2;
    const pillPadX = 14;
    const pillW = urlMetrics.width + pillPadX * 2;

    ctx.fillStyle = '#1A1D1A';
    ctx.beginPath();
    ctx.roundRect(pillX + 3, pillY + 3, pillW, pillH, 10);
    ctx.fill();

    ctx.fillStyle = '#9BE7B8';
    ctx.strokeStyle = '#1A1D1A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1A1D1A';
    ctx.fillText(siteUrl, pillX + pillPadX, 655);

    const dateText = new Date().toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
    const safePartner =
        partnerNickname.length > 16
            ? `${partnerNickname.slice(0, 15)}…`
            : partnerNickname;
    const caption = `You × ${safePartner}  ·  ${dateText}`;
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    const captionWidth = ctx.measureText(caption).width;
    ctx.fillStyle = '#1A1D1A';
    ctx.fillText(caption, rightX + frameW - captionWidth, 654);

    return canvas.toDataURL('image/png');
}
