// Lab data for the Services section variations (S1–S3). Classic script → window.SERVICES / window.IconDots.
window.SERVICES = [
  // names and descriptions exactly as in Figma / the live site; `lines` only breaks the name for the dot labels
  { n: '01', name: 'Website Design & Development', lines: ['Website Design &', 'Development'], icon: '../assets/service-web.png',
    desc: 'Designing and developing engaging, responsive websites that combine intuitive user experiences with seamless functionality and scalable performance.' },
  { n: '02', name: 'E-commerce Solutions', lines: ['E-commerce', 'Solutions'], icon: '../assets/service-commerce.png',
    desc: 'Building comprehensive e-commerce platforms that simplify online selling, streamline transactions, and create seamless shopping experiences.' },
  { n: '03', name: 'Mobile Application Development', lines: ['Mobile Application', 'Development'], icon: '../assets/service-mobile.png',
    desc: 'Creating intuitive, feature-rich mobile applications that connect businesses with their audiences and deliver seamless digital experiences.' },
  { n: '04', name: 'Customized Software & Management Systems', lines: ['Customized Software &', 'Management Systems'], icon: '../assets/service-software.png',
    desc: 'Developing tailored software and intelligent management systems that address specific business needs, optimise operations, and improve efficiency.' },
  { n: '05', name: 'Digital Implementation & Integration', lines: ['Digital Implementation', '& Integration'], icon: '../assets/service-integration.png',
    desc: 'Connecting digital tools, platforms, and systems to create unified technology environments that simplify workflows and enable seamless operations.' },
];
window.SERVICES.forEach((s) => (s.short = s.name)); // older lab pages read .short

// Samples each service icon (black line art) into n points in [-1, 1], y up.
window.IconDots = {
  async load(n, res = 160) {
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const imgs = await Promise.all(window.SERVICES.map((s) => load(s.icon)));
    const cv = document.createElement('canvas'); cv.width = cv.height = res;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    return imgs.map((img) => {
      cx.clearRect(0, 0, res, res); cx.drawImage(img, 0, 0, res, res);
      const d = cx.getImageData(0, 0, res, res).data, hits = [];
      for (let p = 0; p < res * res; p++) {
        const a = d[p * 4 + 3] / 255, lum = (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 765;
        if (a * (1 - lum) > 0.5) hits.push(p);
      }
      const out = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const p = hits[(Math.random() * hits.length) | 0];
        out[i * 2] = ((p % res) + Math.random()) / res * 2 - 1;
        out[i * 2 + 1] = 1 - (((p / res) | 0) + Math.random()) / res * 2;
      }
      return out;
    });
  },
};
