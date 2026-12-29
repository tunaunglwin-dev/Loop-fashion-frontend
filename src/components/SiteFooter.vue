<template>
  <footer class="site-footer">
    <div class="page-width site-footer-content">
      <span><strong>LOOP</strong> © {{ new Date().getFullYear() }}</span>
      <nav aria-label="Footer navigation">
        <RouterLink to="/explore">Explore</RouterLink>
        <RouterLink to="/shop">Shops</RouterLink>
        <RouterLink to="/contact">Contact</RouterLink>
      </nav>
    </div>
  </footer>
</template>
