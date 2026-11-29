let allProjects = [];
let activeCategory = 'All';

function fixPath(path) {
    if (!path) return '';
    return path.startsWith('/') ? path.slice(1) : path;
}

async function loadPortfolioData() {
    try {
        const response = await fetch('projects.json', { cache: 'no-cache' });
        if (!response.ok) throw new Error('Could not load projects.json');
        const data = await response.json();

        // Reverse projects so newest upload in Pages CMS appears FIRST at the top
        allProjects = (data.projects || []).slice().reverse();

        // Build category filter tabs dynamically from CMS categories list
        const categories = data.categories || ['Branding', 'Social Media', 'Events', 'Print & Packaging'];
        renderCategoryTabs(categories);
        renderProjects('All');

        // Render CMS-editable About section
        if (data.about) {
            renderAboutSection(data.about);
        }
    } catch (error) {
        console.error('Portfolio load error:', error);
        const grid = document.getElementById('projectsGrid');
        if (grid) {
            grid.innerHTML = '<p class="loading-text">Unable to load projects right now. Please refresh the page.</p>';
        }
    }
}

function renderCategoryTabs(categories) {
    const filterBar = document.getElementById('filterBar');
    if (!filterBar) return;

    const tabs = ['All', ...categories];
    filterBar.innerHTML = tabs.map(cat => `
        <button class="filter-btn ${cat === 'All' ? 'active' : ''}" data-filter="${cat}">
            ${cat}
        </button>
    `).join('');

    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCategory = btn.dataset.filter;
            renderProjects(activeCategory);
        });
    });
}

function renderProjects(selectedCategory) {
    const grid = document.getElementById('projectsGrid');
    if (!grid) return;

    const filtered = selectedCategory === 'All'
        ? allProjects
        : allProjects.filter(item =>
            (item.category || '').toLowerCase() === selectedCategory.toLowerCase()
        );

    if (filtered.length === 0) {
        grid.innerHTML = `<p class="loading-text">No projects added under "${selectedCategory}" yet.</p>`;
        return;
    }

    grid.innerHTML = filtered.map((project, index) => {
        const slideCount = Array.isArray(project.images) ? project.images.length : 1;
        const coverImg = fixPath(project.cover || (project.images && project.images[0]));

        return `
            <article class="project-card" onclick="openProjectModal(${index})">
                <div class="card-thumb-wrap">
                    <img src="${coverImg}" alt="${project.title}" class="card-thumb" loading="lazy" decoding="async">
                </div>
                <div class="card-body">
                    <div class="card-meta">
                        <span class="card-category">${project.category || 'Branding'}</span>
                        <span class="slide-count">${slideCount} ${slideCount === 1 ? 'Slide' : 'Slides'}</span>
                    </div>
                    <h3>${project.title}</h3>
                    <p>${project.description || 'Visual presentation and design showcase.'}</p>
                    <span class="card-cta">View Project →</span>
                </div>
            </article>
        `;
    }).join('');
}

function renderAboutSection(about) {
    const headingEl = document.getElementById('aboutHeading');
    const leadEl = document.getElementById('aboutLead');
    const bioEl = document.getElementById('aboutBio');
    const statsEl = document.getElementById('aboutStats');
    const timelineEl = document.getElementById('aboutTimeline');

    if (headingEl && about.heading) headingEl.textContent = about.heading;
    if (leadEl && about.lead) leadEl.textContent = about.lead;
    if (bioEl && about.bio) bioEl.textContent = about.bio;

    if (statsEl) {
        statsEl.innerHTML = `
            <div class="stat-box">
                <strong>${about.stat1_num || '5+'}</strong>
                <span>${about.stat1_label || 'Years Creating'}</span>
            </div>
            <div class="stat-box">
                <strong>${about.stat2_num || '30+'}</strong>
                <span>${about.stat2_label || 'Brands & Clients'}</span>
            </div>
            <div class="stat-box">
                <strong>${about.stat3_num || '100%'}</strong>
                <span>${about.stat3_label || 'Custom Vector Work'}</span>
            </div>
        `;
    }

    if (timelineEl && Array.isArray(about.timeline)) {
        timelineEl.innerHTML = about.timeline.map(item => `
            <div class="timeline-item">
                <span class="t-badge">${item.period || ''}</span>
                <h4>${item.role || ''}</h4>
                <p>${item.details || ''}</p>
            </div>
        `).join('');
    }
}

function openProjectModal(index) {
    const list = activeCategory === 'All'
        ? allProjects
        : allProjects.filter(item =>
            (item.category || '').toLowerCase() === activeCategory.toLowerCase()
        );

    const project = list[index];
    if (!project) return;

    const images = (project.images && project.images.length > 0)
        ? project.images
        : [project.cover];

    const modal = document.getElementById('projectPopup');
    const gallery = document.getElementById('modalGallery');

    document.getElementById('modalTitle').innerText = project.title;
    document.getElementById('modalCategory').innerText = project.category || 'Project';
    document.getElementById('modalDesc').innerText = project.description || '';

    gallery.innerHTML = '';
    images.forEach(src => {
        const cleanSrc = fixPath(src);
        if (!cleanSrc) return;
        const img = document.createElement('img');
        img.src = cleanSrc;
        img.alt = project.title;
        img.loading = 'lazy';
        img.decoding = 'async';
        gallery.appendChild(img);
    });

    modal.style.display = 'flex';
    requestAnimationFrame(() => modal.classList.add('active'));
    document.body.style.overflow = 'hidden';
}

function closePopup() {
    const modal = document.getElementById('projectPopup');
    modal.classList.remove('active');
    setTimeout(() => {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }, 250);
}

document.addEventListener('DOMContentLoaded', () => {
    loadPortfolioData();

    const mobileMenu = document.getElementById('mobile-menu');
    const navLinks = document.getElementById('nav-links');
    if (mobileMenu && navLinks) {
        mobileMenu.addEventListener('click', () => {
            mobileMenu.classList.toggle('menu-open');
            navLinks.classList.toggle('menu-open');
        });

        document.querySelectorAll('.nav-item').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.remove('menu-open');
                navLinks.classList.remove('menu-open');
            });
        });
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePopup();
});
