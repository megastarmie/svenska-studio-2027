(function(root) {
  const intervals = [1, 3, 7, 14, 30];
  function addDays(date, count) {
    const d = new Date(date + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + count);
    return d.toISOString().slice(0, 10);
  }
  function today() { return new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); }
  function due(card, day) { return !card.due || card.due <= day; }
  function schedule(card, rating, day) {
    const next = Object.assign({}, card);
    const current = Number.isInteger(card.level) ? card.level : -1;
    next.level = rating === 'again' ? -1 : Math.min(intervals.length - 1, current + (rating === 'easy' ? 2 : 1));
    next.due = rating === 'again' ? day : addDays(day, intervals[Math.max(0, next.level)]);
    next.reviews = (card.reviews || 0) + 1;
    return next;
  }
  function clip(a, b, duration) {
    a = Math.max(0, Number(a)); b = Math.min(Number(duration), Number(b));
    if (![a,b,duration].every(Number.isFinite) || b - a < 0.5) return null;
    return {a:a,b:b};
  }
  function validBackup(value) {
    function validDate(value) {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(value + 'T12:00:00Z');
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }
    if (!value || value.version !== 1 || typeof value.notes !== 'object' || value.notes === null || Array.isArray(value.notes) || !Array.isArray(value.cards) || value.cards.length > 2000) return false;
    if(typeof value.name!=='string'||value.name.length>40||!Number.isInteger(value.selectedDay)||value.selectedDay<1||value.selectedDay>30||!Number.isInteger(value.stage)||value.stage<0||value.stage>5||typeof value.selectedTheme!=='string')return false;
    for(const key of ['steps','completedDays','minutes'])if(!value[key]||typeof value[key]!=='object'||Array.isArray(value[key]))return false;
    if(!Object.values(value.notes).every(v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(x=>typeof x==='string'||typeof x==='boolean')))return false;
    if(!Object.values(value.steps).every(v=>Array.isArray(v)&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=5)&&new Set(v).size===v.length))return false;
    if(!Object.values(value.minutes).every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0))return false;
    if(!Object.keys(value.completedDays).every(k=>/^([1-9]|[12]\d|30)$/.test(k)))return false;
    return value.cards.every(c => c && typeof c.id === 'string' && typeof c.sv === 'string' && typeof c.zh === 'string' && (!c.due || validDate(c.due)) && (c.reviews===undefined||Number.isInteger(c.reviews)&&c.reviews>=0) && (c.level===undefined||Number.isInteger(c.level)&&c.level>=-1&&c.level<intervals.length));
  }
  const api = {addDays:addDays,today:today,due:due,schedule:schedule,clip:clip,validBackup:validBackup};
  if (typeof module !== 'undefined') module.exports = api;
  root.SvenskaModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
