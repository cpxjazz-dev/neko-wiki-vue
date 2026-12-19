import { createRouter, createWebHistory } from 'vue-router'

// 路由级懒加载：每个页面单独成包，进哪页下哪页，首屏只下首页需要的。
const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/live2d', name: 'live2d', component: () => import('@/views/Live2dView.vue') },
    { path: '/pictures', name: 'pictures', component: () => import('@/views/PicturesView.vue') },
    { path: '/diary', name: 'diary', component: () => import('@/views/DiaryListView.vue') },
    { path: '/diary/:slug', name: 'diary-detail', component: () => import('@/views/DiaryDetailView.vue') },
    { path: '/blog', name: 'blog', component: () => import('@/views/BlogListView.vue') },
    { path: '/blog/:slug', name: 'blog-detail', component: () => import('@/views/BlogDetailView.vue') },
    { path: '/projects', name: 'projects', component: () => import('@/views/ProjectsView.vue') },
    { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue') },
    { path: '/share', name: 'share', component: () => import('@/views/ShareView.vue') },
    { path: '/bloggers', name: 'bloggers', component: () => import('@/views/BloggersView.vue') },
    { path: '/prof', name: 'prof', component: () => import('@/views/ProfileView.vue') },
    { path: '/write', name: 'write', component: () => import('@/views/WriteView.vue') },
    { path: '/image-toolbox', name: 'image-toolbox', component: () => import('@/views/ImageToolboxView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
