import type {Topic, TopicReference} from '../types';

const CORE_REFERENCES: TopicReference[] = [
  {id: 'moore-clinical-anatomy', title: 'Clinically Oriented Anatomy', authors: 'Keith L. Moore, Arthur F. Dalley, Anne M. R. Agur', year: '2023', type: 'textbook'},
  {id: 'gray-anatomy', title: "Gray's Anatomy for Students", authors: 'Richard L. Drake, A. Wayne Vogl, Adam W. M. Mitchell', year: '2023', type: 'textbook'},
  {id: 'netter-atlas', title: "Atlas of Human Anatomy", authors: 'Frank H. Netter', year: '2022', type: 'atlas'},
];

function cleanTitle(title: string) {
  return title.replace(/^\s*\d+\s*[-–.]?\s*mavzu\s*:\s*/i, '').trim();
}

/** Adds a consistent, exam-oriented study layer without replacing verified lecture text. */
export function enrichTopics(topics: Topic[]): Topic[] {
  return topics.map((topic) => {
    const title = cleanTitle(topic.title.uz || topic.title.en || 'Anatomiya mavzusi');
    const terms = (topic.terms || []).slice(0, 18).map((term) => `${term.latin} — ${term.uzbek}`).join('; ');
    const marker = '## 📚 Imtihon va amaliyot uchun yo‘riqnoma';
    const addition = [
      '',
      '---',
      marker,
      '',
      `**Mavzu:** ${title}`,
      '',
      '### O‘quv maqsadlari',
      `- ${title} bo‘yicha asosiy anatomik tuzilmalarni nomlash va topografik jihatdan tavsiflash.`,
      '- Tuzilmalarning qismlari, o‘zaro munosabati va asosiy funksional ahamiyatini izohlash.',
      '- Lotincha terminlarni anatomik holat, rasm yoki 3D model bilan bog‘lab yodlash.',
      '',
      '### Tayanch terminlar',
      terms || 'Mavzuga tegishli terminlar ushbu darslikdagi atamalar lug‘atida berilgan.',
      '',
      '### Mustaqil tayyorgarlik algoritmi',
      '1. Avval anatomik holat va tuzilmaning joylashuvini aniqlang.',
      '2. Tuzilmani qismlarga ajratib, lotincha nomlarini takrorlang.',
      '3. Qon ta’minoti, innervatsiyasi va qo‘shni tuzilmalar bilan munosabatini darslikdan tekshiring.',
      '4. 3D model yoki diagrammada tuzilmani mustaqil toping.',
      '5. Mavzu testini ishlab, xatolarni qayta ko‘rib chiqing.',
      '',
      '### Nazorat savollari',
      `- ${title}ning anatomik chegaralari va asosiy qismlari qaysilar?`,
      '- Ushbu mavzudagi tuzilmalar qanday funksional yoki topografik ahamiyatga ega?',
      '- Amaliy mashg‘ulotda bu tuzilmalarni preparat, atlas yoki 3D modelda qanday aniqlaysiz?',
      '',
      '> Klinik xulosalar tashxis o‘rnini bosmaydi. Muhim ma’lumotlarni kafedra darsligi va tasdiqlangan anatomiya atlaslari bilan solishtiring.',
    ].join('\n');

    const theory = topic.theory?.uz || '';
    return {
      ...topic,
      theory: {
        ...topic.theory,
        uz: theory.includes(marker) ? theory : `${theory}${addition}`,
      },
      references: [...CORE_REFERENCES, ...(topic.references || [])].filter((ref, index, list) => list.findIndex((item) => item.id === ref.id) === index),
    };
  });
}
