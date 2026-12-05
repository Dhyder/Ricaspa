
(function() {
  "use strict";

  function toggleScrolled() {
    const selectBody = document.querySelector('body');
    const selectHeader = document.querySelector('#header');
    if (!selectHeader.classList.contains('scroll-up-sticky') && !selectHeader.classList.contains('sticky-top') && !selectHeader.classList.contains('fixed-top')) return;
    window.scrollY > 100 ? selectBody.classList.add('scrolled') : selectBody.classList.remove('scrolled');
  }

  document.addEventListener('scroll', toggleScrolled);
  window.addEventListener('load', toggleScrolled);

  
  const mobileNavToggleBtn = document.querySelector('.mobile-nav-toggle');

  function mobileNavToogle() {
    document.querySelector('body').classList.toggle('mobile-nav-active');
    mobileNavToggleBtn.classList.toggle('bi-list');
    mobileNavToggleBtn.classList.toggle('bi-x');
  }
  if (mobileNavToggleBtn) {
    mobileNavToggleBtn.addEventListener('click', mobileNavToogle);
  }

  document.querySelectorAll('#navmenu a').forEach(navmenu => {
    navmenu.addEventListener('click', () => {
      if (document.querySelector('.mobile-nav-active')) {
        mobileNavToogle();
      }
    });

  });

  
  document.querySelectorAll('.navmenu .toggle-dropdown').forEach(navmenu => {
    navmenu.addEventListener('click', function(e) {
      e.preventDefault();
      this.parentNode.classList.toggle('active');
      this.parentNode.nextElementSibling.classList.toggle('dropdown-active');
      e.stopImmediatePropagation();
    });
  });

 
  // The script runs after the page markup. Third-party assets can finish loading independently.
  document.querySelector('#preloader')?.remove();

  let scrollTop = document.querySelector('.scroll-top');

  function toggleScrollTop() {
    if (scrollTop) {
      window.scrollY > 100 ? scrollTop.classList.add('active') : scrollTop.classList.remove('active');
    }
  }
  scrollTop?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

  window.addEventListener('load', toggleScrollTop);
  document.addEventListener('scroll', toggleScrollTop);


  function aosInit() {
    if (typeof AOS === 'undefined' || !document.querySelector('[data-aos]')) return;
    AOS.init({
      duration: 600,
      easing: 'ease-in-out',
      once: true,
      mirror: false
    });
  }
  aosInit();

  function initSwiper() {
    document.querySelectorAll(".init-swiper").forEach(function(swiperElement) {
      let config = JSON.parse(
        swiperElement.querySelector(".swiper-config").innerHTML.trim()
      );

      if (swiperElement.classList.contains("swiper-tab")) {
        initSwiperWithCustomPagination(swiperElement, config);
      } else {
        new Swiper(swiperElement, config);
      }
    });
  }

  initSwiper();


  new PureCounter();

  document.querySelectorAll('.isotope-layout').forEach(function(isotopeItem) {
    let layout = isotopeItem.getAttribute('data-layout') ?? 'masonry';
    let filter = isotopeItem.getAttribute('data-default-filter') ?? '*';
    let sort = isotopeItem.getAttribute('data-sort') ?? 'original-order';

    const container = isotopeItem.querySelector('.isotope-container');
    const items = [...container.querySelectorAll('.isotope-item')];
    const more = isotopeItem.closest('.menu')?.querySelector('[data-menu-more]');
    const twoColumns = window.matchMedia('(min-width: 992px)');
    const pageSize = () => twoColumns.matches ? 12 : 6;
    let limit = pageSize();
    const grid = new Isotope(container, {
      itemSelector: '.isotope-item',
      layoutMode: layout,
      sortBy: sort
    });
    function arrange() {
      const matches = items.filter(item => item.matches(filter));
      const visible = new Set(more ? matches.slice(0, limit) : matches);
      grid.arrange({ filter: item => visible.has(item) });
      if (more) more.hidden = visible.size >= matches.length;
      if (typeof aosInit === 'function') aosInit();
    }
    container.addEventListener('load', () => grid.layout(), true);
    isotopeItem.querySelectorAll('.isotope-filters li').forEach(function (tab) {
      tab.tabIndex = 0;
      tab.setAttribute('role', 'button');
      tab.setAttribute('aria-pressed', String(tab.classList.contains('filter-active')));
      tab.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          tab.click();
        }
      });
      tab.addEventListener('click', () => {
        const previous = isotopeItem.querySelector('.filter-active');
        previous.classList.remove('filter-active');
        previous.setAttribute('aria-pressed', 'false');
        tab.classList.add('filter-active');
        tab.setAttribute('aria-pressed', 'true');
        filter = tab.dataset.filter;
        limit = pageSize();
        arrange();
      });
    });
    twoColumns.addEventListener('change', () => {
      limit = pageSize();
      arrange();
    });
    more?.querySelector('button').addEventListener('click', () => {
      const firstNew = items.filter(item => item.matches(filter))[limit];
      limit += pageSize();
      arrange();
      firstNew?.querySelector('a')?.focus({ preventScroll: true });
    });
    arrange();

  });


  window.addEventListener('load', function(e) {
    if (window.location.hash) {
      if (document.querySelector(window.location.hash)) {
        setTimeout(() => {
          let section = document.querySelector(window.location.hash);
          let scrollMarginTop = getComputedStyle(section).scrollMarginTop;
          window.scrollTo({
            top: section.offsetTop - parseInt(scrollMarginTop),
            behavior: 'smooth'
          });
        }, 100);
      }
    }
  });

 
  let navmenulinks = document.querySelectorAll('.navmenu a');

  function navmenuScrollspy() {
    navmenulinks.forEach(navmenulink => {
      if (!navmenulink.hash) return;
      let section = document.querySelector(navmenulink.hash);
      if (!section) return;
      let position = window.scrollY + 200;
      if (position >= section.offsetTop && position <= (section.offsetTop + section.offsetHeight)) {
        document.querySelectorAll('.navmenu a.active').forEach(link => link.classList.remove('active'));
        navmenulink.classList.add('active');
      } else {
        navmenulink.classList.remove('active');
      }
    })
  }
  window.addEventListener('load', navmenuScrollspy);
  document.addEventListener('scroll', navmenuScrollspy);

})();