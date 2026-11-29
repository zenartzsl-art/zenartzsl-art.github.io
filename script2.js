let allFeaturedProjects = [];
let allCollections = [];

function fixPath(path) {
    if (!path) return '';
    return path.startsWith('/') ? path.slice(1) : path;
}

async function loadPortfolioData() {
    try {
        const response = await fetch('projects.json', { cache: 'no-cache' });
        if (!response.ok) throw new Error('Could not load projects.json');
        const data = await response.json();

        // Reverse featured list so newly added items in Pages CMS appear FIRST at the top
        allFeaturedProjects = (data.featured || []).slice().reverse();
        allCollections = data.collections || [];

        renderFeaturedProjects('All');
        renderCollections();
    } catch (error) {
        console.error('Portfolio load error:', error);
        const grid = document.getElementById('featuredGrid');
        if (grid) {
            grid.innerHTML = '<p class="loading-text">Unable to load projects right now. Please refresh the page.</p>';
        }
    }
}

function renderFeaturedProjects(selectedCategory) {
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;

    const filtered = selectedCategory === 'All'
        ? allFeaturedProjects
        : allFeaturedProjects.filter(item => item.category === selectedCategory);

    if (filtered.length === 0) {
        grid.innerHTML = '<p class="loading-text">No projects in this category yet.</p>';
        return;
    }

    grid.innerHTML = filtered.map((project, index) => {
        const slideCount = Array.isArray(project.images) ? project.images.length : 1;
        const coverImg = fixPath(project.cover || (project.images && project.images[0]));

        return `
            <article class="project-card" onclick="openProjectModal(${index}, '${selectedCategory}')">
                <div class="card-thumb-wrap">
                    <img src="${coverImg}" alt="${project.title}" class="card-thumb" loading="lazy" decoding="async">
                </div>
                <div class="card-body">
                    <div class="card-meta">
                        <span class="card-category">${project.category || 'Branding'}</span>
                        <span class="slide-count">${slideCount} ${slideCount === 1 ? 'Slide' : 'Slides'}</span>
                    </div>
                    <h3>${project.title}</h3>
                    <p>${project.description || 'Brand identity and visual presentation.'}</p>
                    <span class="card-cta">View Case Study →</span>
                </div>
            </article>
        `;
    }).join('');
}

function renderCollections() {
    const grid = document.getElementById('collectionsGrid');
    if (!grid) return;

    grid.innerHTML = allCollections.map((col, index) => {
        const count = Array.isArray(col.images) ? col.images.length : 0;
        const coverImg = fixPath(col.cover || (col.images && col.images[0]));

        return `
            <article class="collection-card" onclick="openCollectionModal(${index})">
                <img src="${coverImg}" alt="${col.title}" class="collection-thumb" loading="lazy" decoding="async">
                <div class="collection-info">
                    <h3>${col.title}</h3>
                    <p>${col.subtitle || ''} • ${count} items</p>
                </div>
            </article>
        `;
    }).join('');
}

function openProjectModal(index, selectedCategory) {
    const list = selectedCategory === 'All'
        ? allFeaturedProjects
        : allFeaturedProjects.filter(item => item.category === selectedCategory);

    const project = list[index];
    if (!project) return;

    const images = (project.images && project.images.length > 0)
        ? project.images
        : [project.cover];

    showModal(project.title, project.category || 'Featured Project', project.description || '', images);
}

function openCollectionModal(index) {
    const col = allCollections[index];
    if (!col) return;

    showModal(col.title, col.category || 'Design Archive', col.subtitle || '', col.images || []);
}

function showModal(title, category, description, images) {
    const modal = document.getElementById('projectPopup');
    const gallery = document.getElementById('modalGallery');

    document.getElementById('modalTitle').innerText = title;
    document.getElementById('modalCategory').innerText = category;
    document.getElementById('modalDesc').innerText = description;

    gallery.innerHTML = '';
    images.forEach(src => {
        const cleanSrc = fixPath(src);
        if (!cleanSrc) return;
        const img = document.createElement('img');
        img.src = cleanSrc;
        img.alt = title;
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

    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderFeaturedProjects(btn.dataset.filter);
        });
    });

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
