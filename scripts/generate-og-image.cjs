const { createCanvas, loadImage } = require('canvas');
const path = require('path');
const fs = require('fs');

async function generateOGImage() {
  const WIDTH = 1200;
  const HEIGHT = 630;
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const DARK_PURPLE = '#3B2042';
  const ORANGE = '#F7941D';
  const LIGHT_PURPLE = '#5B3A6B';
  const DEEP_PURPLE = '#2A1530';

  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, DEEP_PURPLE);
  gradient.addColorStop(0.5, DARK_PURPLE);
  gradient.addColorStop(1, LIGHT_PURPLE);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.globalAlpha = 0.08;
  ctx.beginPath();
  ctx.arc(200, 500, 300, 0, Math.PI * 2);
  ctx.fillStyle = ORANGE;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(1000, 100, 250, 0, Math.PI * 2);
  ctx.fillStyle = '#7B5EA7';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(600, 600, 200, 0, Math.PI * 2);
  ctx.fillStyle = ORANGE;
  ctx.fill();
  ctx.globalAlpha = 1.0;

  const logoImg = await loadImage(path.join(__dirname, '..', 'client', 'public', 'jamjarpro-logo.png'));
  const logoHeight = 60;
  const logoWidth = logoHeight * (logoImg.width / logoImg.height);
  
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  
  const tempCanvas = createCanvas(logoWidth, logoHeight);
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.drawImage(logoImg, 0, 0, logoWidth, logoHeight);
  
  const imageData = tempCtx.getImageData(0, 0, logoWidth, logoHeight);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
    }
  }
  tempCtx.putImageData(imageData, 0, 0);
  ctx.drawImage(tempCanvas, 60, 60, logoWidth, logoHeight);
  ctx.restore();

  const leftContentX = 60;
  const leftContentWidth = 520;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.textBaseline = 'top';

  const headline = 'Stop chasing payments.\nStart playing music.';
  const headlineLines = headline.split('\n');
  let headlineY = 180;
  headlineLines.forEach(line => {
    ctx.fillText(line, leftContentX, headlineY);
    headlineY += 58;
  });

  ctx.fillStyle = ORANGE;
  ctx.font = '600 22px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('Gig Management for Musicians', leftContentX, 320);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '400 18px "Inter", "Helvetica Neue", Arial, sans-serif';
  
  const description = 'Track gigs, manage expenses, create invoices, and grow your music career.';
  const words = description.split(' ');
  let descLine = '';
  let descY = 370;
  const maxWidth = leftContentWidth;
  
  words.forEach(word => {
    const testLine = descLine + (descLine ? ' ' : '') + word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && descLine) {
      ctx.fillText(descLine, leftContentX, descY);
      descLine = word;
      descY += 26;
    } else {
      descLine = testLine;
    }
  });
  if (descLine) {
    ctx.fillText(descLine, leftContentX, descY);
  }

  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.roundRect(leftContentX, 440, 200, 48, 24);
  ctx.fill();
  
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 16px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Join the Waitlist →', leftContentX + 24, 464);
  ctx.textBaseline = 'top';

  ctx.fillStyle = 'rgba(247, 148, 29, 0.3)';
  ctx.fillRect(leftContentX, 520, leftContentWidth, 2);
  
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.font = '400 14px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('www.jamjarpro.com', leftContentX, 540);

  const screenshot = await loadImage(path.join(__dirname, '..', 'client', 'public', 'dashboard-screenshot.jpg'));
  
  const phoneWidth = 280;
  const phoneHeight = 560;
  const phoneX = 780;
  const phoneY = 40;
  const borderRadius = 30;
  const bezelWidth = 8;

  ctx.save();
  ctx.translate(phoneX + phoneWidth / 2, phoneY + phoneHeight / 2);
  ctx.rotate(-3 * Math.PI / 180);
  ctx.translate(-(phoneX + phoneWidth / 2), -(phoneY + phoneHeight / 2));

  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetX = 10;
  ctx.shadowOffsetY = 15;
  
  ctx.fillStyle = '#1A1A2E';
  ctx.beginPath();
  ctx.roundRect(phoneX - bezelWidth, phoneY - bezelWidth, phoneWidth + bezelWidth * 2, phoneHeight + bezelWidth * 2, borderRadius + 4);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  const frameGradient = ctx.createLinearGradient(phoneX - bezelWidth, phoneY, phoneX + phoneWidth + bezelWidth, phoneY + phoneHeight);
  frameGradient.addColorStop(0, '#2D2D3F');
  frameGradient.addColorStop(0.5, '#3D3D5C');
  frameGradient.addColorStop(1, '#2D2D3F');
  ctx.fillStyle = frameGradient;
  ctx.beginPath();
  ctx.roundRect(phoneX - bezelWidth, phoneY - bezelWidth, phoneWidth + bezelWidth * 2, phoneHeight + bezelWidth * 2, borderRadius + 4);
  ctx.fill();

  ctx.beginPath();
  ctx.roundRect(phoneX, phoneY, phoneWidth, phoneHeight, borderRadius);
  ctx.clip();
  
  const imgAspect = screenshot.width / screenshot.height;
  const phoneAspect = phoneWidth / phoneHeight;
  let drawWidth, drawHeight, drawX, drawY;
  
  if (imgAspect < phoneAspect) {
    drawWidth = phoneWidth;
    drawHeight = phoneWidth / imgAspect;
    drawX = phoneX;
    drawY = phoneY;
  } else {
    drawHeight = phoneHeight;
    drawWidth = phoneHeight * imgAspect;
    drawX = phoneX - (drawWidth - phoneWidth) / 2;
    drawY = phoneY;
  }
  
  ctx.drawImage(screenshot, drawX, drawY, drawWidth, drawHeight);

  ctx.restore();

  const notchWidth = 100;
  const notchHeight = 24;
  const notchX = phoneX + (phoneWidth - notchWidth) / 2;
  const notchY = phoneY - bezelWidth;

  ctx.save();
  ctx.translate(phoneX + phoneWidth / 2, phoneY + phoneHeight / 2);
  ctx.rotate(-3 * Math.PI / 180);
  ctx.translate(-(phoneX + phoneWidth / 2), -(phoneY + phoneHeight / 2));
  
  ctx.fillStyle = '#1A1A2E';
  ctx.beginPath();
  ctx.roundRect(notchX, notchY, notchWidth, notchHeight, [0, 0, 12, 12]);
  ctx.fill();
  ctx.restore();

  const buffer = canvas.toBuffer('image/jpeg', { quality: 0.92 });
  const outputPath = path.join(__dirname, '..', 'client', 'public', 'og-image.jpg');
  fs.writeFileSync(outputPath, buffer);
  console.log(`OG image generated at ${outputPath} (${buffer.length} bytes)`);
}

generateOGImage().catch(err => {
  console.error('Failed to generate OG image:', err);
  process.exit(1);
});
