const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
 try{
  const page=await browser.newPage();
  const svg=fs.readFileSync('icon.svg','utf8');
  for(const size of [16,32,48,64,96,128,256,1024]){
   const png=await page.evaluate(async({svg,size})=>{
    const img=new Image();
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,0,0,size,size);
    return canvas.toDataURL().split(',')[1];
   },{svg,size});
   fs.writeFileSync(size===1024?'OrangeBuddy.png':'extension/icon-'+size+'.png',Buffer.from(png,'base64'));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
