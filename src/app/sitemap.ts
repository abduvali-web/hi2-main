import type { MetadataRoute } from "next";

/**
 * Enhanced Sitemap with Dynamic Content and SEO Optimization
 * Includes all pages, images, and multilingual support
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const now = new Date();

  // Enhanced route configuration with comprehensive page coverage
  const routes = [
    // Main pages
    { path: "/", changeFrequency: "weekly", priority: 1.0, images: ["/og-home-uz.png", "/og-home-ru.png"] },
    { path: "/about", changeFrequency: "monthly", priority: 0.8, images: ["/og-about-uz.png", "/og-about-ru.png"] },
    { path: "/contact", changeFrequency: "monthly", priority: 0.8, images: ["/og-contact-uz.png", "/og-contact-ru.png"] },
    { path: "/pricing", changeFrequency: "weekly", priority: 0.9, images: ["/og-pricing-uz.png", "/og-pricing-ru.png"] },
    { path: "/features", changeFrequency: "weekly", priority: 0.9, images: ["/og-features-uz.png", "/og-features-ru.png"] },
    { path: "/blog", changeFrequency: "daily", priority: 0.7, images: ["/og-blog-uz.png", "/og-blog-ru.png"] },
    { path: "/careers", changeFrequency: "monthly", priority: 0.6, images: ["/og-careers-uz.png", "/og-careers-ru.png"] },
    { path: "/faq", changeFrequency: "monthly", priority: 0.6, images: ["/og-faq-uz.png", "/og-faq-ru.png"] },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3, images: ["/og-terms-uz.png", "/og-terms-ru.png"] },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3, images: ["/og-privacy-uz.png", "/og-privacy-ru.png"] },
    
    // Admin pages
    { path: "/admin/login", changeFrequency: "weekly", priority: 0.5, images: ["/og-admin-login-uz.png", "/og-admin-login-ru.png"] },
    { path: "/admin/dashboard", changeFrequency: "weekly", priority: 0.7, images: ["/og-admin-dashboard-uz.png", "/og-admin-dashboard-ru.png"] },
    { path: "/admin/orders", changeFrequency: "daily", priority: 0.8, images: ["/og-admin-orders-uz.png", "/og-admin-orders-ru.png"] },
    { path: "/admin/couriers", changeFrequency: "weekly", priority: 0.7, images: ["/og-admin-couriers-uz.png", "/og-admin-couriers-ru.png"] },
    { path: "/admin/clients", changeFrequency: "weekly", priority: 0.7, images: ["/og-admin-clients-uz.png", "/og-admin-clients-ru.png"] },
    { path: "/admin/analytics", changeFrequency: "weekly", priority: 0.6, images: ["/og-admin-analytics-uz.png", "/og-admin-analytics-ru.png"] },
    { path: "/admin/settings", changeFrequency: "monthly", priority: 0.5, images: ["/og-admin-settings-uz.png", "/og-admin-settings-ru.png"] },
    
    // Courier pages
    { path: "/courier/dashboard", changeFrequency: "daily", priority: 0.8, images: ["/og-courier-dashboard-uz.png", "/og-courier-dashboard-ru.png"] },
    { path: "/courier/orders", changeFrequency: "daily", priority: 0.8, images: ["/og-courier-orders-uz.png", "/og-courier-orders-ru.png"] },
    { path: "/courier/profile", changeFrequency: "monthly", priority: 0.6, images: ["/og-courier-profile-uz.png", "/og-courier-profile-ru.png"] },
    { path: "/courier/earnings", changeFrequency: "weekly", priority: 0.7, images: ["/og-courier-earnings-uz.png", "/og-courier-earnings-ru.png"] },
    
    // Low admin pages
    { path: "/low-admin/dashboard", changeFrequency: "daily", priority: 0.7, images: ["/og-low-admin-dashboard-uz.png", "/og-low-admin-dashboard-ru.png"] },
    { path: "/low-admin/orders", changeFrequency: "daily", priority: 0.7, images: ["/og-low-admin-orders-uz.png", "/og-low-admin-orders-ru.png"] },
    
    // Middle admin pages
    { path: "/middle-admin/dashboard", changeFrequency: "daily", priority: 0.7, images: ["/og-middle-admin-dashboard-uz.png", "/og-middle-admin-dashboard-ru.png"] },
    { path: "/middle-admin/analytics", changeFrequency: "weekly", priority: 0.6, images: ["/og-middle-admin-analytics-uz.png", "/og-middle-admin-analytics-ru.png"] },
    
    // Super admin pages
    { path: "/super-admin/dashboard", changeFrequency: "daily", priority: 0.8, images: ["/og-super-admin-dashboard-uz.png", "/og-super-admin-dashboard-ru.png"] },
    { path: "/super-admin/analytics", changeFrequency: "weekly", priority: 0.7, images: ["/og-super-admin-analytics-uz.png", "/og-super-admin-analytics-ru.png"] },
    { path: "/super-admin/settings", changeFrequency: "monthly", priority: 0.5, images: ["/og-super-admin-settings-uz.png", "/og-super-admin-settings-ru.png"] },
    
    // Success pages
    { path: "/order-success", changeFrequency: "weekly", priority: 0.6, images: ["/og-success-uz.png", "/og-success-ru.png"] },
    { path: "/payment-success", changeFrequency: "weekly", priority: 0.6, images: ["/og-payment-success-uz.png", "/og-payment-success-ru.png"] },
    { path: "/registration-success", changeFrequency: "weekly", priority: 0.6, images: ["/og-registration-success-uz.png", "/og-registration-success-ru.png"] }
  ] as const;

  // Generate sitemap entries with enhanced SEO
  const sitemapEntries = routes.map((route) => {
    const entry: MetadataRoute.SitemapEntry = {
      url: new URL(route.path, baseUrl).toString(),
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
      // Add images if available
      ...(route.images && { images: route.images.map(image => ({
        loc: new URL(image, baseUrl).toString(),
        title: `${route.path} - ${image.split('/').pop()?.split('.')[0]} image`,
        caption: `Open Graph image for ${route.path} page`
      })) }
    }
  });

  return sitemapEntries;
}