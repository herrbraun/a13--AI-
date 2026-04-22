export const welcomeQuotes = [
  '你若决定灿烂，山无遮，海无拦。',
  '种一棵树最好的时间是十年前，其次是现在。',
  '真正重要的不是你站在哪里，而是你正朝哪个方向前进。',
  '把时间放在进步上，而不是焦虑上，结果会慢慢靠近你。',
  '每一次认真准备，都会在未来的某个时刻给你回应。',
  '成长不是一跃而成，而是不断把今天做得比昨天更清晰。',
  '路不会永远笔直，但只要方向正确，弯路也能积累力量。'
];

export function getRandomWelcomeQuote() {
  return welcomeQuotes[Math.floor(Math.random() * welcomeQuotes.length)];
}
