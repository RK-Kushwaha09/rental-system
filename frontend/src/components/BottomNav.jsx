import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppIcon } from './AppIcons';

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const [visible, setVisible] = useState(true);
  const lastScrollYRef = useRef(0);
  const scrollStopTimerRef = useRef(null);
  const navRef = useRef(null);
  const activeItemRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  const currentPath = location.pathname;

  const navItems = [
    { label: 'Home', path: '/home', iconName: 'home' },
    { label: 'Rooms', path: '/rooms', iconName: 'rooms' },
    { label: 'Tenants', path: '/tenants', iconName: 'tenants' },
    { label: 'Bills', path: '/bills', iconName: 'bills' },
    { label: 'Maintenance', path: '/maintenance', iconName: 'maintenance', compactAlt: 'Maint.' },
    { label: 'More', path: '/more', iconName: 'more' },
  ];

  // Keep navbar visible on navigation and bring active item cleanly into view
  useEffect(() => {
    setVisible(true);
    lastScrollYRef.current = window.pageYOffset || document.documentElement.scrollTop || 0;
    const raf = window.requestAnimationFrame(() => {
      if (activeItemRef.current && navRef.current && navRef.current.scrollWidth > navRef.current.clientWidth) {
        activeItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [currentPath]);

  // YouTube-style scroll behavior:
  // - Fixed at the bottom of the viewport (visible screen)
  // - Hides smoothly when scrolling down actively to give full reading space
  // - Appears immediately when scrolling up
  // - Wherever user stops scrolling, automatically reveals after a brief pause
  // - Always visible at top and bottom of page
  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
          const diff = currentScrollY - lastScrollYRef.current;

          // Always visible at the very top of the page
          if (currentScrollY < 30) {
            setVisible(true);
            lastScrollYRef.current = currentScrollY;
            ticking = false;
            return;
          }

          // Always visible if reaching near the end of the document
          const windowHeight = window.innerHeight;
          const docHeight = document.documentElement.scrollHeight;
          if (currentScrollY + windowHeight >= docHeight - 40) {
            setVisible(true);
            lastScrollYRef.current = currentScrollY;
            ticking = false;
            return;
          }

          // Scroll DOWN: tuck away navbar for full viewing area
          if (diff > 8) {
            setVisible(false);
          }
          // Scroll UP: immediately reveal navbar
          else if (diff < -6) {
            setVisible(true);
          }

          // YouTube behavior: whenever user stops scrolling, reveal navbar at the bottom of the screen!
          if (scrollStopTimerRef.current) {
            clearTimeout(scrollStopTimerRef.current);
          }
          scrollStopTimerRef.current = setTimeout(() => {
            setVisible(true);
          }, 200);

          lastScrollYRef.current = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollStopTimerRef.current) {
        clearTimeout(scrollStopTimerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse' || !navRef.current) return;
    if (navRef.current.scrollWidth <= navRef.current.clientWidth) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: navRef.current.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || !navRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    if (dragStateRef.current.moved) {
      navRef.current.scrollLeft = dragStateRef.current.startScrollLeft - dx;
    }
  };

  const handlePointerEnd = () => {
    dragStateRef.current.active = false;
  };

  const handleWheel = (e) => {
    if (!navRef.current || navRef.current.scrollWidth <= navRef.current.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      navRef.current.scrollLeft += e.deltaY;
    }
  };

  return (
    <>
      {/* Layout Spacer so the page's last cards/buttons are never hidden behind the fixed bar */}
      <div className="bottom-nav-spacer" style={{ height: '64px', width: '100%', flexShrink: 0, pointerEvents: 'none' }} />

      {/* YouTube-Style Fixed Floating Bottom Navigation */}
      <nav
        ref={navRef}
        className={`bottom-nav ${visible ? 'nav-visible' : 'nav-hidden'}`}
        aria-label="Main Navigation"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onWheel={handleWheel}
      >
        {navItems.map((item) => {
          const isActive =
            item.label === 'Home'
              ? currentPath === '/home' || currentPath === '/dashboard' || currentPath === '/'
              : item.label === 'Rooms'
              ? currentPath.startsWith('/rooms')
              : item.label === 'Tenants'
              ? currentPath.startsWith('/tenants')
              : item.label === 'Bills'
              ? currentPath.startsWith('/bills')
              : item.label === 'Maintenance'
              ? currentPath.startsWith('/maintenance')
              : item.label === 'More'
              ? currentPath.startsWith('/more')
              : currentPath === item.path;

          return (
            <button
              key={item.label}
              ref={isActive ? activeItemRef : null}
              type="button"
              className={`bottom-nav-item ${isActive ? 'active' : ''} ${item.compactAlt ? 'bottom-nav-item--maintenance' : ''}`}
              onClick={() => {
                if (dragStateRef.current.moved) {
                  dragStateRef.current.moved = false;
                  return;
                }
                navigate(item.path);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              title={item.label}
            >
              <AppIcon
                name={item.iconName}
                size={21}
                strokeWidth={isActive ? 2 : 1.8}
                active={isActive}
              />
              <span className="bottom-nav-label">
                {item.compactAlt ? (
                  <>
                    <span className="bottom-nav-label-full">{item.label}</span>
                    {!isActive && (
                      <span className="bottom-nav-label-short" aria-hidden="true">
                        {item.compactAlt}
                      </span>
                    )}
                  </>
                ) : (
                  item.label
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
