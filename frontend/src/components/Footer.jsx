import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Youtube, Mail } from 'lucide-react';

export const Footer = () => {
  const footerLinks = [
    {
      title: 'Navigation',
      links: [
        { label: 'Accueil', path: '/' },
        { label: 'Films', path: '/movies' },
        { label: 'Séries', path: '/series' },
      ],
    },
    {
      title: 'Catégories',
      links: [
        { label: 'Action', path: '/movies?genre=Action' },
        { label: 'Comédie', path: '/movies?genre=Comédie' },
        { label: 'Drame', path: '/movies?genre=Drame' },
        { label: 'Horreur', path: '/movies?genre=Horreur' },
      ],
    },
    {
      title: 'Compte',
      links: [
        { label: 'Mon Profil', path: '/profile' },
        { label: 'Ma Liste', path: '/watchlist' },
      ],
    },
    {
      title: 'Aide',
      links: [
        { label: 'FAQ', path: '#' },
        { label: 'Contact', path: '#' },
        { label: 'Conditions', path: '#' },
      ],
    },
  ];

  const socialLinks = [
    { icon: Facebook, href: '#', label: 'Facebook' },
    { icon: Twitter, href: '#', label: 'Twitter' },
    { icon: Instagram, href: '#', label: 'Instagram' },
    { icon: Youtube, href: '#', label: 'YouTube' },
  ];

  return (
    <footer data-testid="footer" className="bg-[#0A0A0A] border-t border-white/5">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-12 py-10 sm:py-12 md:py-16">
        {/* Top Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 sm:gap-8 lg:gap-12 mb-8 sm:mb-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-4 lg:col-span-1 mb-4 lg:mb-0">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center">
                <span className="text-white font-black text-lg sm:text-xl">F</span>
              </div>
              <span className="text-xl sm:text-2xl font-black tracking-tight">
                <span className="text-white">Flix</span>
                <span className="bg-gradient-to-r from-[#7C3AED] to-[#2563EB] bg-clip-text text-transparent">Vibe</span>
              </span>
            </Link>
            <p className="text-[#94A3B8] text-xs sm:text-sm mb-4 sm:mb-6 max-w-xs">
              Votre destination pour le streaming de films et séries.
            </p>
            <div className="flex gap-2 sm:gap-3">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="p-2 sm:p-2.5 rounded-full bg-white/5 hover:bg-[#7C3AED] text-[#94A3B8] hover:text-white transition-all duration-300"
                >
                  <social.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          {footerLinks.map((section) => (
            <div key={section.title}>
              <h3 className="text-white font-semibold mb-3 sm:mb-4 text-sm sm:text-base">{section.title}</h3>
              <ul className="space-y-2 sm:space-y-3">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.path}
                      className="text-[#94A3B8] hover:text-white text-xs sm:text-sm transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 sm:pt-8 border-t border-white/5">
          <p className="text-[#475569] text-xs sm:text-sm text-center sm:text-left">
            © {new Date().getFullYear()} FlixVibe. Tous droits réservés.
          </p>
          <div className="flex items-center gap-4 sm:gap-6">
            <Link to="#" className="text-[#475569] hover:text-white text-xs sm:text-sm transition-colors">
              Conditions
            </Link>
            <Link to="#" className="text-[#475569] hover:text-white text-xs sm:text-sm transition-colors">
              Confidentialité
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
