import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { name: 'Home', path: '/' },
    { name: 'Discover', path: '/discover' },
    { name: 'Watchlist', path: '/watchlist' },
    { name: 'For You', path: '/recommendations' },
    { name: 'Search', path: '/search' },
    { name: 'Profile', path: '/profile' }
  ];

  return (
    <footer style={{
      backgroundColor: 'var(--bg-secondary)',
      borderTop: '1px solid var(--border-primary)',
      marginTop: '64px',
      padding: '40px 16px 24px'
    }}>
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '32px',
          marginBottom: '28px'
        }}>
          <div>
            <Link to="/" style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              textDecoration: 'none',
              fontSize: '22px',
              fontWeight: 'bold',
              color: 'var(--text-primary)',
              marginBottom: '12px'
            }}>
              <img
                src="/FilmFusion.png"
                alt="FilmFusion Logo"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px'
                }}
              />
              FilmFusion
            </Link>
            <p style={{
              color: 'var(--text-secondary)',
              lineHeight: '1.6',
              fontSize: '14px',
              maxWidth: '320px'
            }}>
              Discover, rate, and organize your favorite movies with personalized recommendations.
            </p>
          </div>

          <div>
            <h3 style={{
              color: 'var(--text-primary)',
              fontSize: '16px',
              fontWeight: '600',
              marginBottom: '12px'
            }}>
              Quick Links
            </h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '6px 16px'
            }}>
              {quickLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  style={{
                    color: 'var(--text-secondary)',
                    textDecoration: 'none',
                    padding: '4px 0',
                    transition: 'color 0.2s ease',
                    fontSize: '14px'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.color = 'var(--accent-primary)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.color = 'var(--text-secondary)';
                  }}
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 style={{
              color: 'var(--text-primary)',
              fontSize: '16px',
              fontWeight: '600',
              marginBottom: '12px'
            }}>
              Features
            </h3>
            <ul style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              color: 'var(--text-secondary)',
              fontSize: '14px'
            }}>
              <li>Personalized recommendations</li>
              <li>Rate and review films</li>
              <li>Manage your watchlist</li>
            </ul>
          </div>
        </div>

        <div style={{
          borderTop: '1px solid var(--border-primary)',
          paddingTop: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '13px',
            margin: 0
          }}>
            © {currentYear} FilmFusion. All rights reserved. Built with passion for movie lovers.
          </p>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '13px',
            margin: 0
          }}>
            Made for learning and fun by{' '}
            <a
              href="https://vooidaditya.in"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: 'var(--accent-primary)',
                textDecoration: 'none',
                fontWeight: '600'
              }}
            >
              vooidaditya.in
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
