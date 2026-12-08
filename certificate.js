const QR=require('./vendor/qrcode-terminal/vendor/QRCode');
const EC=require('./vendor/qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel');
function pdfEscape(s){return String(s).normalize('NFC').replace(/[^\x20-\xff]/g,'?').replace(/([\\()])/g,'\\$1')}
function pdf(lines,qrValue){let stream='0.04 0.13 0.21 rg 0 0 842 595 re f\n0.95 0.97 0.98 rg 18 18 806 559 re f\n0.10 0.36 0.38 rg 35 35 772 525 re S\n'; let y=515; for(const [value,size] of lines){let text=pdfEscape(value);stream+=`BT /F1 ${size} Tf 0.07 0.17 0.25 rg 60 ${y} Td (${text}) Tj ET\n`;y-=size+20;} if(qrValue){const q=new QR(-1,EC.L);q.addData(qrValue);q.make();const n=q.getModuleCount(),s=100/n;stream+='1 1 1 rg 670 50 120 120 re f\n0 0 0 rg\n';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))stream+=`${(680+c*s).toFixed(3)} ${(60+(n-1-r)*s).toFixed(3)} ${s.toFixed(3)} ${s.toFixed(3)} re f\n`;}
const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',`<< /Length ${Buffer.byteLength(stream,'latin1')} >>\nstream\n${stream}endstream`];let out='%PDF-1.4\n',offsets=[0];objs.forEach((o,i)=>{offsets.push(Buffer.byteLength(out,'latin1'));out+=`${i+1} 0 obj\n${o}\nendobj\n`});let start=Buffer.byteLength(out,'latin1');out+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;return Buffer.from(out,'latin1')}
function modernCertificate(c,qrValue){
let stream='';
const navy='0.04 0.10 0.23',blue='0.02 0.33 0.87',sky='0.10 0.58 0.98',pale='0.87 0.94 1',gray='0.28 0.31 0.37';
const rect=(x,y,w,h,color)=>{stream+=`${color} rg ${x} ${y} ${w} ${h} re f\n`};
const poly=(points,color)=>{stream+=`${color} rg ${points[0].join(' ')} m ${points.slice(1).map(p=>p.join(' ')+' l').join(' ')} h f\n`};
const line=(x,y,x2,y2,color=blue,w=1)=>{stream+=`${color} RG ${w} w ${x} ${y} m ${x2} ${y2} l S\n`};
// Helvetica width estimates used for alignment and automatic fitting.
const width=(v,size,bold)=>Array.from(String(v)).reduce((a,ch)=>a+('ilI.,:;!|'.includes(ch)?0.27:'mwMW@'.includes(ch)?0.88:ch===' '?0.28:/[A-ZÁÉÍÓÚÑ]/.test(ch)?0.69:0.55),0)*size;
const text=(v,x,y,size,color=navy,bold=false,max=700)=>{v=String(v);while(width(v,size,bold)>max&&size>9)size--;let left=x-width(v,size,bold)/2;stream+=`BT /${bold?'F2':'F1'} ${size} Tf ${color} rg ${left.toFixed(2)} ${y} Td (${pdfEscape(v)}) Tj ET\n`};
rect(0,0,842,595,'1 1 1');
poly([[0,595],[225,595],[0,365]],pale);poly([[0,595],[150,595],[0,438]],sky);poly([[0,595],[86,595],[0,505]],blue);
poly([[842,0],[620,0],[842,220]],pale);poly([[842,0],[698,0],[842,144]],sky);poly([[842,0],[760,0],[842,83]],blue);
stream+=`${sky} RG 1.5 w 13 13 816 569 re S\n`;
poly([[310,545],[337,558],[364,545],[337,532]],blue);poly([[320,538],[320,527],[337,520],[354,527],[354,538],[337,530]],blue);
text('Aula++',440,529,38,navy,true);line(240,493,395,493,sky);line(447,493,602,493,sky);
stream+=`${blue} RG 2.5 w 407 495 m 417 485 l 436 505 l S\n`;
text('CERTIFICADO DE FINALIZACIÓN',421,449,32,navy,true,700);
text('Se otorga a',421,410,21,gray);text(c.name.toUpperCase(),421,352,46,blue,true,690);line(180,337,662,337,sky);
text('por haber completado satisfactoriamente el curso',421,307,19,gray,false,690);
rect(110,242,622,44,pale);text(c.title,421,256,26,navy,true,590);
const date=new Date(c.issued);const dateLabel=Number.isNaN(date.getTime())?String(c.issued).slice(0,10):new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeZone:'UTC'}).format(date);
text('Emitido el '+dateLabel,421,215,17,gray);
line(105,115,310,115,navy);line(532,115,737,115,navy);text('Instructor',207,96,14);text('Aula++ · Plataforma educativa',634,96,13);
text('Certificación digital',207,134,13,gray);text('Emisión automática',634,134,13,gray);
const q=new QR(-1,EC.L);q.addData(qrValue);q.make();const n=q.getModuleCount(),u=86/(n+8);rect(378,105,86,86,'1 1 1');for(let r=0;r<n;r++)for(let j=0;j<n;j++)if(q.isDark(r,j))rect((378+(j+4)*u).toFixed(4),(105+(n+3-r)*u).toFixed(4),u.toFixed(4),u.toFixed(4),'0 0 0');
text('Verificar certificado',421,91,12);text('Folio: '+c.folio,421,48,15,navy,true,480);
const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 6 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',`<< /Length ${Buffer.byteLength(stream,'latin1')} >>\nstream\n${stream}endstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];let out='%PDF-1.4\n',offsets=[0];objs.forEach((o,i)=>{offsets.push(Buffer.byteLength(out,'latin1'));out+=`${i+1} 0 obj\n${o}\nendobj\n`});let start=Buffer.byteLength(out,'latin1');out+='xref\n0 7\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;return Buffer.from(out,'latin1')}
module.exports=pdf;
module.exports.modernCertificate=modernCertificate;
