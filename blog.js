/* BLOG SETUP
   1. In Google Sheets, add columns in row 1: slug, title, date, category, excerpt, body
   2. File > Share > Publish to web > pick the sheet tab > format "CSV" > Publish. Paste the link below.
   3. Add a row per post. Separate paragraphs in "body" with a blank line. Slug: lowercase-with-dashes.
   New rows appear on the site automatically; nothing to upload to GitHub.
   If the link is empty or fails, the starter posts below are shown. */
var SHEET_CSV_URL = '';

var STARTER = [
 {slug:'choose-an-arduino-case',title:'How to choose a 3D printed case for your Arduino',date:'2026-11-20',category:'Electronics',excerpt:'Fit, ventilation and mounting: what to check before you order an enclosure.',
  body:'A good case starts with the board, not the box. Measure the board, the tallest component and any shield or sensor you plan to stack. Leave at least 2 mm of clearance around the edges.\n\nCheck port positions, add vents if the board runs warm, and decide how it will mount: screws, snap-fit or wall hooks. Send us your board model and we will build the cut-outs to match.'},
 {slug:'petg-vs-pla-functional-parts',title:'PETG vs PLA: which filament for functional parts?',date:'2026-11-12',category:'Materials',excerpt:'A plain comparison of strength, heat and finish for everyday parts.',
  body:'PLA prints sharp and cheap but softens at low temperatures and can crack under repeated stress. PETG is tougher, handles more heat and flexes before it breaks, which suits cases, brackets and small gears.\n\nNeither replaces machined metal for heavy loads. For light-duty parts and prototypes, PETG is usually the better first choice.'},
 {slug:'prototype-in-48-hours',title:'From sketch to prototype in 48 hours',date:'2026-11-05',category:'Prototyping',excerpt:'How small teams use 3D printing to test fit before committing to tooling.',
  body:'Printing a prototype lets you hold the idea, find the clash and fix it in the next version. Start with a rough model, print one part, test the fit and revise.\n\nSend us the file, the size and what the part must do. We will suggest a material and a print orientation that keeps the part strong where it matters.'},
 {slug:'custom-figurine-brief',title:'How to brief a custom 3D printed figurine',date:'2026-10-28',category:'Figurines',excerpt:'What to send so your figurine comes out right the first time.',
  body:'Send front, side and back reference images, the height you want and where it will sit. Say if it is a display piece or a handled toy, since thin parts need extra thickness.\n\nWe can print from your own 3D file or model from references. Ask about sanding and priming if you plan to paint it.'}
];

function csv(t){var r=[],row=[],c='',q=false,i,ch;
 for(i=0;i<t.length;i++){ch=t[i];
  if(q){if(ch=='"'){if(t[i+1]=='"'){c+='"';i++}else q=false}else c+=ch}
  else if(ch=='"')q=true;
  else if(ch==','){row.push(c);c=''}
  else if(ch=='\n'){row.push(c);r.push(row);row=[];c=''}
  else if(ch!='\r')c+=ch}
 if(c||row.length){row.push(c);r.push(row)}
 var h=r.shift().map(function(x){return x.trim().toLowerCase()});
 return r.filter(function(x){return x.length>1}).map(function(x){var o={};h.forEach(function(k,j){o[k]=(x[j]||'').trim()});return o})
}

function el(tag,text,cls,parent){var e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;if(parent)parent.appendChild(e);return e}

function render(posts){
 var out=document.getElementById('out'),bt=document.getElementById('bt'),slug=location.hash.slice(1),p;
 out.textContent='';out.className='grid';bt.textContent='Blog';document.title='3D Printing Blog: Guides for Makers and Product Teams | Layerform';
 posts.sort(function(a,b){return a.date<b.date?1:-1});
 p=posts.filter(function(x){return x.slug===slug})[0];
 if(p){
  out.className='post wrap';bt.textContent=p.title;document.title=p.title+' | Layerform';
  el('small',p.category+', '+p.date,'',out);
  p.body.split(/\n\s*\n/).forEach(function(t){el('p',t,'',out)});
  var a=el('a','Back to all posts','btn',out);a.href='#';
 }else posts.forEach(function(x){
  var a=el('a','','card',out);a.href='#'+x.slug;
  el('small',x.category+', '+x.date,'',a);el('h3',x.title,'',a);el('p',x.excerpt,'',a);
 });
}

(function(){
 var posts=STARTER;
 function go(){render(posts)}
 addEventListener('hashchange',function(){go();scrollTo(0,0)});
 go();
 if(!SHEET_CSV_URL)return;
 fetch(SHEET_CSV_URL).then(function(r){return r.text()}).then(function(t){
  var rows=csv(t).filter(function(x){return x.slug&&x.title&&x.body});
  if(rows.length){posts=rows;go()}
 }).catch(function(){});
})();
