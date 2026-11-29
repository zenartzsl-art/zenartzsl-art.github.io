let allProjects = [];
let activeCategory = 'All';
let isExpanded = false;
const INITIAL_LIMIT = 6;

function fixPath(path) {
    if (!path) return '';
    return path.startsWith('/') ? path.slice(1) : path;
}

async function loadPortfolioData() {
    try {
        const res = await fetch('projects.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error('Failed to fetch projects.json');
        const data = await res.json();

        allProjects = (data.projects || []).slice().reverse();
        renderCategoryTabs(data.categories || []);
        renderProjects('All');

        if (data.about) renderAboutSection(data.about);
    } catch (err) {
        const grid = document.getElementById('projectsGrid');
        if (grid) grid.innerHTML = '<p class="empty-msg">No projects available right now.</p>';
    }
}

function renderCategoryTabs(categories) {
    const filterBar = document.getElementById('filterBar');
    if (!filterBar) return;

    const tabs = ['All', ...categories];
    filterBar.innerHTML = tabs.map(cat => `
        <button class="filter-btn ${cat === 'All' ? 'active' : ''}" data-filter="${cat}">${cat}</button>
    `).join('');

    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            filterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCategory = btn.dataset.filter;
            isExpanded = false;
            renderProjects(activeCategory);
        });
    });
}

function getFilteredProjects(category) {
    return category === 'All'
        ? allProjects
        : allProjects.filter(p => (p.category || '').toLowerCase() === category.toLowerCase());
}

function renderProjects(selectedCategory) {
    const grid = document.getElementById('projectsGrid');
    if (!grid) return;

    const filtered = getFilteredProjects(selectedCategory);

    // Ensure Load More button container exists right below the grid
    let btnWrap = document.getElementById('loadMoreWrap');
    if (!btnWrap) {
        btnWrap = document.createElement('div');
        btnWrap.id = 'loadMoreWrap';
        btnWrap.className = 'load-more-wrap';
        grid.insertAdjacentElement('afterend', btnWrap);
    }

    if (filtered.length === 0) {
        grid.innerHTML = `<p class="empty-msg">No projects in "${selectedCategory}" yet. Add them via Admin.</p>`;
        btnWrap.innerHTML = '';
        return;
    }

    const visibleProjects = isExpanded ? filtered : filtered.slice(0, INITIAL_LIMIT);

    grid.innerHTML = visibleProjects.map((project, index) => {
        const slides = Array.isArray(project.images) ? project.images.length : 1;
        const cover = fixPath(project.cover || (project.images && project.images[0]));

        return `
            <article class="project-card" onclick="openProjectModal(${index})">
                <div class="card-thumb-wrap">
                    <img src="${cover}" alt="${project.title || ''}" class="card-thumb" loading="lazy" decoding="async">
                </div>
                <div class="card-body">
                    <div class="card-meta">
                        <span class="card-category">${project.category || 'Project'}</span>
                        <span class="slide-count">${slides} ${slides === 1 ? 'Slide' : 'Slides'}</span>
                    </div>
                    <h3>${project.title || ''}</h3>
                    <p>${project.description || ''}</p>
                    <span class="card-cta">View Project →</span>
                </div>
            </article>
        `;
    }).join('');

    if (filtered.length > INITIAL_LIMIT) {
        const remaining = filtered.length - INITIAL_LIMIT;
        btnWrap.innerHTML = `
            <button type="button" class="btn-secondary load-more-btn" onclick="toggleProjectsExpand()">
                ${isExpanded ? 'Show Less ↑' : `Show More Projects (+${remaining}) ↓`}
            </button>
        `;
    } else {
        btnWrap.innerHTML = '';
    }
}

function toggleProjectsExpand() {
    isExpanded = !isExpanded;
    renderProjects(activeCategory);

    if (!isExpanded) {
        const workSection = document.getElementById('work');
        if (workSection) workSection.scrollIntoView({ behavior: 'smooth' });
    }
}

function renderAboutSection(about) {
    const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el && val) el.textContent = val;
    };

    setText('aboutHeading', about.heading);
    setText('aboutLead', about.lead);
    setText('aboutBio', about.bio);

    const statsEl = document.getElementById('aboutStats');
    if (statsEl) {
        const stats = [
            { num: about.stat1_num, label: about.stat1_label },
            { num: about.stat2_num, label: about.stat2_label },
            { num: about.stat3_num, label: about.stat3_label }
        ].filter(s => s.num || s.label);

        statsEl.innerHTML = stats.map(s => `
            <div class="stat-box">
                <strong>${s.num || ''}</strong>
                <span>${s.label || ''}</span>
            </div>
        `).join('');
    }

    const timelineEl = document.getElementById('aboutTimeline');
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
    const list = getFilteredProjects(activeCategory);
    const project = list[index];
    if (!project) return;

    const images = (project.images && project.images.length > 0) ? project.images : [project.cover];
    const modal = document.getElementById('projectPopup');
    const gallery = document.getElementById('modalGallery');

    document.getElementById('modalTitle').textContent = project.title || '';
    document.getElementById('modalCategory').textContent = project.category || '';
    document.getElementById('modalDesc').textContent = project.description || '';

    gallery.innerHTML = images.map(src => {
        const clean = fixPath(src);
        return clean ? `<img src="${clean}" alt="${project.title || ''}" loading="lazy" decoding="async">` : '';
    }).join('');

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closePopup() {
    document.getElementById('projectPopup').classList.remove('active');
    document.body.style.overflow = 'auto';
}

document.addEventListener('DOMContentLoaded', () => {
    loadPortfolioData();

    const menuBtn = document.getElementById('mobile-menu');
    const navLinks = document.getElementById('nav-links');
    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => navLinks.classList.toggle('menu-open'));
        navLinks.querySelectorAll('.nav-item').forEach(a =>
            a.addEventListener('click', () => navLinks.classList.remove('menu-open'))
        );
    }
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closePopup();
});
