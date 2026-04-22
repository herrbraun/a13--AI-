import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';

import App from './App.vue';
import router from './router';
import { initializeTheme } from './composables/useTheme';
import { setupIdleLogout } from './composables/useIdleLogout';
import './styles/global.scss';

initializeTheme();

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);
app.use(ElementPlus);

app.mount('#app');
setupIdleLogout(router);
