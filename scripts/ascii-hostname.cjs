// 이 PC 이름이 한글이라 Vercel CLI가 오류를 냄 (HTTP 헤더에 PC 이름을 넣음).
// 사용법: $env:NODE_OPTIONS='--require ./scripts/ascii-hostname.cjs'; vercel ...
const os = require("os");
os.hostname = () => "training-pc";
