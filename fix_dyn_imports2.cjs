const fs = require('fs');
let content = fs.readFileSync('src/utils/phoneUtils.ts', 'utf8');

content = content.replace(/import \{ collection, getDocs, doc, writeBatch, serverTimestamp, query, where \} from 'firebase\/firestore';/, "import { collection, getDocs, doc, writeBatch, serverTimestamp, query, where, getDoc } from 'firebase/firestore';");
content = content.replace(/const \{ getDoc \} = await import\('firebase\/firestore'\);\n/g, "");

fs.writeFileSync('src/utils/phoneUtils.ts', content);
