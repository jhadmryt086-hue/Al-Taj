document.addEventListener('DOMContentLoaded', () => {
    // State management for products and cart
    const API_URL = 'http://localhost:5000/api';
    let products = [];
    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    // Fetch products from backend
    const fetchProducts = async () => {
        try {
            const response = await fetch(`${API_URL}/products`);
            products = await response.json();
            renderProducts();
        } catch (err) {
            console.error('Error fetching products:', err);
            // Fallback to local if server is down (optional)
            products = JSON.parse(localStorage.getItem('products')) || [];
            renderProducts();
        }
    };

    fetchProducts();

    // --- UI Selectors ---
    const productGrid = document.querySelector('.product-grid');
    const cartBtn = document.getElementById('cart-btn');
    const closeCartBtn = document.getElementById('close-cart');
    const cartSidebar = document.getElementById('cart-sidebar');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartBadge = document.querySelector('.cart-badge');
    const totalAmountSpan = document.getElementById('total-amount');

    // --- Cart Actions ---
    const toggleCart = () => {
        cartSidebar.classList.toggle('active');
        cartOverlay.classList.toggle('active');
    };

    cartBtn.addEventListener('click', toggleCart);
    closeCartBtn.addEventListener('click', toggleCart);
    cartOverlay.addEventListener('click', toggleCart);

    const updateCartUI = () => {
        cartItemsContainer.innerHTML = '';
        let total = 0;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<div class="empty-cart-msg">السلة فارغة حالياً</div>';
        } else {
            cart.forEach((item, index) => {
                total += item.price;
                const itemEl = document.createElement('div');
                itemEl.className = 'cart-item animate-fade';
                itemEl.innerHTML = `
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <p>${item.price} شيكل</p>
                    </div>
                    <button class="btn-remove-item" data-index="${index}">
                        <i class="fas fa-trash"></i>
                    </button>
                `;
                cartItemsContainer.appendChild(itemEl);
            });
        }

        cartBadge.textContent = cart.length;
        totalAmountSpan.textContent = total;
        localStorage.setItem('cart', JSON.stringify(cart));

        // Add event listeners for removal
        document.querySelectorAll('.btn-remove-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = btn.getAttribute('data-index');
                cart.splice(index, 1);
                updateCartUI();
            });
        });
    };

    // --- WhatsApp Order Flow ---
    const sendOrderToWhatsApp = () => {
        if (cart.length === 0) {
            alert('السلة فارغة! يرجى إضافة منتجات أولاً.');
            return;
        }

        const orderId = Date.now();
        const total = cart.reduce((sum, item) => sum + item.price, 0);

        // Save order for Admin via API
        const orderData = {
            items: cart.map(item => ({ name: item.name, price: item.price })),
            total: total,
            status: 'new'
        };

        fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        })
            .then(res => res.json())
            .then(data => console.log('Order saved to DB:', data))
            .catch(err => console.error('Error saving order:', err));

        let message = `طلب جديد من سوبر ماركت التاج:\n\n`;
        cart.forEach((item, i) => {
            message += `${i + 1}. ${item.name} - ${item.price} شيكل\n`;
        });
        message += `\nالمجموع الكلي: ${total} شيكل\n\nأرجو تجهيز الطلب للتوصيل/الاستلام.`;

        const phone = "970590000000"; // Store phone
        const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');

        // Clear cart after order
        cart = [];
        updateCartUI();
        toggleCart();
    };

    document.querySelector('.btn-checkout').addEventListener('click', sendOrderToWhatsApp);

    // Link main hero/nav 'Order Now' buttons to scroll to showroom
    document.querySelectorAll('.btn-primary').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelector('#showroom').scrollIntoView({ behavior: 'smooth' });
        });
    });

    const addToCart = (product) => {
        cart.push(product);
        updateCartUI();
        // Visual feedback
        const badge = document.querySelector('.cart-badge');
        badge.style.transform = 'scale(1.5)';
        setTimeout(() => badge.style.transform = 'scale(1)', 300);
    };

    // --- Product Loading ---
    const renderProducts = (filter = 'الكل') => {
        productGrid.innerHTML = '';
        const filtered = filter === 'الكل'
            ? products
            : products.filter(p => p.category.includes(filter) || filter.includes(p.category));

        filtered.forEach(p => {
            const card = document.createElement('div');
            card.className = 'product-card glass animate-fade';
            card.innerHTML = `
                <div class="product-img">
                    <img src="${p.img}" alt="${p.name}">
                    <div class="price-tag">${p.price} ₪</div>
                </div>
                <div class="product-info">
                    <h3>${p.name}</h3>
                    <p>أجود أنواع المنتجات المتوفرة في السوق.</p>
                    <div class="product-actions">
                        <button class="btn-add-cart" data-id="${p.id}">
                            <i class="fas fa-cart-plus"></i> إضافة للسلة
                        </button>
                        <button class="btn-view">التفاصيل</button>
                    </div>
                </div>
            `;
            productGrid.appendChild(card);
        });

        // Add listeners to new buttons
        document.querySelectorAll('.btn-add-cart').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const product = products.find(p => p.id == id);
                addToCart(product);
            });
        });
    };

    // --- Filter Handlers ---
    const filterBtns = document.querySelectorAll('.filter-tabs button');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderProducts(btn.textContent.trim());
        });
    });

    // --- Smooth Scrolling ---
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                window.scrollTo({
                    top: target.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });

    // Initialize
    renderProducts();
    updateCartUI();
});
