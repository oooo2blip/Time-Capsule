<template>
  <div class="app-container">
    <TitleBar />
    <router-view />
  </div>
</template>

<script setup lang="ts">
import TitleBar from './components/TitleBar.vue'
</script>

<style>
#app {
  width: 100%;
  height: 100%;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
