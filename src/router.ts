import { createRouter, createWebHistory } from 'vue-router'
import DiscoverView from './views/DiscoverView.vue'
import SearchView from './views/SearchView.vue'
import RandomView from './views/RandomView.vue'
import FavoritesView from './views/FavoritesView.vue'
import CollectionsView from './views/CollectionsView.vue'
import AboutView from './views/AboutView.vue'
import EasternEuropeView from './views/EasternEuropeView.vue'

export default createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'discover', component: DiscoverView },
    { path: '/search', name: 'search', component: SearchView },
    { path: '/random', name: 'random', component: RandomView },
    { path: '/favorites', name: 'favorites', component: FavoritesView },
    { path: '/collections', name: 'collections', component: CollectionsView },
    { path: '/about', name: 'about', component: AboutView },
    { path: '/eastern-europe', name: 'easternEurope', component: EasternEuropeView },
  ],
})
