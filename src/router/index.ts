import { createRouter, createWebHistory } from 'vue-router'
import AboutView from '@/views/AboutView.vue'
import BlogDetailView from '@/views/BlogDetailView.vue'
import BloggersView from '@/views/BloggersView.vue'
import BlogListView from '@/views/BlogListView.vue'
import DiaryDetailView from '@/views/DiaryDetailView.vue'
import DiaryListView from '@/views/DiaryListView.vue'
import HomeView from '@/views/HomeView.vue'
import ImageToolboxView from '@/views/ImageToolboxView.vue'
import Live2dView from '@/views/Live2dView.vue'
import PicturesView from '@/views/PicturesView.vue'
import ProfileView from '@/views/ProfileView.vue'
import ProjectsView from '@/views/ProjectsView.vue'
import ShareView from '@/views/ShareView.vue'
import WriteView from '@/views/WriteView.vue'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/live2d', name: 'live2d', component: Live2dView },
    { path: '/pictures', name: 'pictures', component: PicturesView },
    { path: '/diary', name: 'diary', component: DiaryListView },
    { path: '/diary/:slug', name: 'diary-detail', component: DiaryDetailView },
    { path: '/blog', name: 'blog', component: BlogListView },
    { path: '/blog/:slug', name: 'blog-detail', component: BlogDetailView },
    { path: '/projects', name: 'projects', component: ProjectsView },
    { path: '/about', name: 'about', component: AboutView },
    { path: '/share', name: 'share', component: ShareView },
    { path: '/bloggers', name: 'bloggers', component: BloggersView },
    { path: '/prof', name: 'prof', component: ProfileView },
    { path: '/write', name: 'write', component: WriteView },
    { path: '/image-toolbox', name: 'image-toolbox', component: ImageToolboxView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
