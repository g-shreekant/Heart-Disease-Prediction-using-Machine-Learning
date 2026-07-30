// Load CSV, parse with PapaParse, compute simple summaries and render charts
function qs(sel){return document.querySelector(sel)}

fetch('heart.csv').then(r=>r.text()).then(text=>{
  const parsed = Papa.parse(text, {header:true, dynamicTyping:true, skipEmptyLines:true});
  const data = parsed.data;
  init(data);
}).catch(err=>{
  qs('#count').textContent = 'Error loading heart.csv (serve via HTTP)';
  console.error(err);
});

function init(rows){
  const n = rows.length;
  qs('#count').textContent = n;
  const ages = rows.map(r=>r.age).filter(v=>typeof v==='number');
  const avgAge = (ages.reduce((a,b)=>a+b,0)/ages.length).toFixed(1);
  qs('#avg-age').textContent = avgAge;
  const pos = rows.filter(r=>Number(r.target)===1).length;
  qs('#positive').textContent = pos + ' (' + ((pos/n*100).toFixed(1)) + '%)';

  // target distribution
  const targets = [0,1].map(t=>rows.filter(r=>Number(r.target)===t).length);
  new Chart(qs('#targetChart'),{
    type:'pie',
    data:{labels:['No disease (0)','Disease (1)'],datasets:[{data:targets,backgroundColor:['#6c757d','#dc3545']}]},
    options:{plugins:{legend:{position:'bottom'}}}
  });

  // age histogram (bins of 10 years)
  const bins = ["<40","40-49","50-59","60-69","70+"]; const counts=[0,0,0,0,0];
  ages.forEach(a=>{ if(a<40)counts[0]++; else if(a<50)counts[1]++; else if(a<60)counts[2]++; else if(a<70)counts[3]++; else counts[4]++; });
  new Chart(qs('#ageChart'),{
    type:'bar',
    data:{labels:bins,datasets:[{label:'Patients',data:counts,backgroundColor:'#007bff'}]},
    options:{scales:{y:{beginAtZero:true}}}
  });
}

// Simple heuristic risk estimator
function estimateRisk({age,trestbps,chol,thalach,exang}){
  let score = 0;
  if(age>=60) score+=2; else if(age>=50) score+=1;
  if(trestbps>140) score+=1; else if(trestbps>120) score+=0.5;
  if(chol>240) score+=1; if(thalach<140) score+=1;
  if(Number(exang)===1) score+=1.5;
  // map score to category
  if(score>=4) return {level:'High',score};
  if(score>=2) return {level:'Moderate',score};
  return {level:'Low',score};
}

qs('#riskForm').addEventListener('submit', e=>{
  e.preventDefault();
  const age = Number(qs('#age').value);
  const trestbps = Number(qs('#trestbps').value);
  const chol = Number(qs('#chol').value);
  const thalach = Number(qs('#thalach').value);
  const exang = qs('#exang').value;
  const r = estimateRisk({age,trestbps,chol,thalach,exang});
  qs('#riskResult').textContent = `Estimated risk: ${r.level} (score ${r.score.toFixed(1)}). This is a heuristic demo, not medical advice.`;
});
