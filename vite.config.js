import {defineConfig} from 'vite'
export default defineConfig({
 server:{watch:{ignored:['**/assets/raw/**','**/temp/**','**/.cache/**','**/devlog/**']},fs:{deny:['.env','.env.*','**/.git/**','**/prompts/**','**/assets/raw/**','**/temp/**','**/devlog/sessions/**','DESIGN.md','PROMPT_01.md']}},
 build:{target:'esnext'}
})
