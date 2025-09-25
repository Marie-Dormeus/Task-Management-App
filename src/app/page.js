"use client";
import { useState, useEffect } from 'react';
import Head from 'next/head';
import styles from './page.module.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTwitter, faFacebook, faLinkedin, faInstagram } from '@fortawesome/free-brands-svg-icons';

import { 
  faUsers, 
  faTasks, 
  faUserLock, 
  faClock,
  faCheckCircle,
  faArrowRight,
  faChevronDown,
  faUserPlus,
  faRocket,
  faShieldAlt,
  faLightbulb,
  faHandshake,
  faComments,
  faChartLine,
  faCog
} from '@fortawesome/free-solid-svg-icons';

export default function Home() {
  const [scrollPosition, setScrollPosition] = useState(0);

  const year = new Date().getFullYear();

  useEffect(() => {
    const handleScroll = () => {
      setScrollPosition(window.scrollY);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      <Head>
        <title>TeamTasker | Collaborative Task Management</title>
        <meta name="description" content="Organize tasks and collaborate with your team effectively" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" />
      </Head>
      
      <div className={styles.wrapper}>

        {/* Navbar */}
<section className={styles.navbar}>
  <div className={styles.navbarContent}>
    <div className={styles.navbarLogo}>
      <h3>TeamTasker</h3>
    </div>
    <div className={styles.navbarLinks}>
      <a href="/login" className={`${styles.navButton} ${styles.navButtonsecondary}`}>Sign In</a>
      <a href="/create" className={`${styles.navButton} ${styles.navButtonPrimary}`}>Sign Up</a>
    </div>
  </div>
</section>

        {/* Hero Section (unchanged as requested) */}
        <section className={styles.hero}>
          <div className={styles.heroBackground} style={{ transform: `translateY(${scrollPosition * 0.5}px)` }}></div>
          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>
              <span className={styles.titleLine}>Organize tasks.</span>
              <span className={styles.titleLine}>Collaborate with your team.</span>
              <span className={styles.titleLine}>Stay productive.</span>
            </h1>
            <p className={styles.heroSubtitle}>A simple team task manager where you can create teams, invite members, and manage tasks together — without complexity.</p>
            <button className={`${styles.ctaButton} ${styles.pulse}`}>
              Get Started <FontAwesomeIcon icon={faArrowRight} className={styles.buttonIcon} />
            </button>
          </div>
          <div className={styles.scrollIndicator}>
            <div className={styles.mouse}>
              <div className={styles.wheel}></div>
            </div>
            <FontAwesomeIcon icon={faChevronDown} className={styles.scrollArrow} />
          </div>
        </section>

        {/* Features Section - Redesigned */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>What TeamTasker Offers</h2>
            <p className={styles.sectionSubtitle}>Everything you need for effective team task management</p>
          </div>
          <div className={styles.featuresGrid}>
            <div className={`${styles.featureCard} ${styles.cardHover}`}>
              <div className={styles.featureImage}>
                <img src="https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="User security" />
              </div>
              <h3>User Accounts & Security</h3>
              <p>Create an account, secure login, and manage sessions safely.</p>
            </div>
            <div className={`${styles.featureCard} ${styles.cardHover}`}>
              <div className={styles.featureImage}>
                <img src="https://images.unsplash.com/photo-1611224923853-80b023f02d71?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Task management" />
              </div>
              <h3>Task Management</h3>
              <p>Create tasks, mark them as done, set deadlines & priorities.</p>
            </div>
            <div className={`${styles.featureCard} ${styles.cardHover}`}>
              <div className={styles.featureImage}>
                <img src="https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Team collaboration" />
              </div>
              <h3>Team Collaboration</h3>
              <p>Invite users to your team, share tasks, and track progress together.</p>
            </div>
            <div className={`${styles.featureCard} ${styles.cardHover}`}>
              <div className={styles.featureImage}>
                <img src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" alt="Session management" />
              </div>
              <h3>Session Management</h3>
              <p>Stay logged in securely, automatic timeouts, and simple logout.</p>
            </div>
          </div>
        </section>

        {/* Visual Showcase Section - New */}
        <section className={styles.visualShowcase}>
          <div className={styles.showcaseContent}>
            <div className={styles.showcaseText}>
              <h2>Work Together in Perfect Harmony</h2>
              <p>TeamTasker brings your team together with intuitive tools designed for seamless collaboration. No more confusion about who's doing what or when things are due.</p>
              <ul className={styles.showcaseList}>
                <li><FontAwesomeIcon icon={faCheckCircle} /> Real-time task updates</li>
                <li><FontAwesomeIcon icon={faCheckCircle} /> Visual progress tracking</li>
                <li><FontAwesomeIcon icon={faCheckCircle} /> Smart notifications</li>
              </ul>
            </div>
            <div className={styles.showcaseImage}>
              <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Team collaboration" />
            </div>
          </div>
        </section>

        {/* How It Works Section - Redesigned */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>How TeamTasker Works</h2>
            <p className={styles.sectionSubtitle}>Getting started is simple and straightforward</p>
          </div>
          <div className={styles.stepsContainer}>
            <div className={`${styles.step} ${styles.fadeIn}`}>
              <div className={styles.stepVisual}>
                <div className={styles.stepImage}>
                  <img src="https://images.unsplash.com/photo-1568992687947-868a62a9f521?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80" alt="Create account" />
                </div>
                <div className={styles.stepNumber}>1</div>
              </div>
              <h3>Create an account</h3>
              <p>Sign up in seconds with your email address</p>
            </div>
            <div className={`${styles.step} ${styles.fadeIn}`} style={{animationDelay: '0.2s'}}>
              <div className={styles.stepVisual}>
                <div className={styles.stepImage}>
                  <img src="https://images.unsplash.com/photo-1579389083078-4e7018379f7e?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80" alt="Invite team members" />
                </div>
                <div className={styles.stepNumber}>2</div>
              </div>
              <h3>Start a team and invite others</h3>
              <p>Create your team and invite members with a simple link</p>
            </div>
            <div className={`${styles.step} ${styles.fadeIn}`} style={{animationDelay: '0.4s'}}>
              <div className={styles.stepVisual}>
                <div className={styles.stepImage}>
                  <img src="https://images.unsplash.com/photo-1611224923853-80b023f02d71?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80" alt="Track tasks" />
                </div>
                <div className={styles.stepNumber}>3</div>
              </div>
              <h3>Create & track tasks together</h3>
              <p>Add tasks, assign them, and track progress in real-time</p>
            </div>
          </div>
        </section>

        {/* Testimonials Section - New */}
        <section className={styles.testimonials}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Trusted by Teams Worldwide</h2>
            <p className={styles.sectionSubtitle}>See what our users are saying about TeamTasker</p>
          </div>
          <div className={styles.testimonialGrid}>
            <div className={styles.testimonialCard}>
              <div className={styles.testimonialContent}>
                <p>"TeamTasker has transformed how our remote team collaborates. We're 40% more productive since we started using it."</p>
              </div>
              <div className={styles.testimonialAuthor}>
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80" alt="Sarah Johnson" />
                <div>
                  <h4>Sarah Johnson</h4>
                  <p>Project Manager, TechCorp</p>
                </div>
              </div>
            </div>
            <div className={styles.testimonialCard}>
              <div className={styles.testimonialContent}>
                <p>"The intuitive interface makes it so easy to onboard new team members. We've cut our training time in half!"</p>
              </div>
              <div className={styles.testimonialAuthor}>
                <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80" alt="Maya Rodriguez" />
                <div>
                  <h4>Maya Rodriguez</h4>
                  <p>Team Lead, DesignStudio</p>
                </div>
              </div>
            </div>
            <div className={styles.testimonialCard}>
              <div className={styles.testimonialContent}>
                <p>"Finally a task management tool that doesn't get in the way of actual work. Simple, effective, and powerful."</p>
              </div>
              <div className={styles.testimonialAuthor}>
                <img src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&q=80" alt="James Wilson" />
                <div>
                  <h4>James Wilson</h4>
                  <p>Developer, CodeCraft</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits Section - Redesigned */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Why Choose TeamTasker?</h2>
            <p className={styles.sectionSubtitle}>Experience the difference with our powerful features</p>
          </div>
          <div className={styles.benefitsGrid}>
            <div className={styles.benefitCard}>
              <div className={styles.benefitImage}>
                <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80" alt="Easy to use" />
              </div>
              <div className={styles.benefitContent}>
                <h3>Lightweight and easy to use</h3>
                <p>Simple interface that gets you started in minutes without overwhelming features.</p>
              </div>
            </div>
            <div className={styles.benefitCard}>
              <div className={styles.benefitImage}>
                <img src="https://images.unsplash.com/photo-1572177812156-58036aae439c?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80" alt="Versatile" />
              </div>
              <div className={styles.benefitContent}>
                <h3>Works for both personal and team tasks</h3>
                <p>Manage your own tasks or collaborate with your entire team in one seamless platform.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className={styles.ctaSection}>
          <div className={styles.ctaBackground}></div>
          <div className={styles.ctaContent}>
            <h2>Ready to boost your team's productivity?</h2>
            <p>Join thousands of productive teams using TeamTasker</p>
            <div className={styles.ctaButtons}>
              <button className={`${styles.ctaButtonPrimary} ${styles.pulse}`}>
                Sign Up Now <FontAwesomeIcon icon={faArrowRight} className={styles.buttonIcon} />
              </button>
              <button className={styles.ctaButtonSecondary}>Login</button>
            </div>
          </div>
        </section>

        {/* Footer */}
<footer className={styles.footer}>
  <div className={styles.footerContent}>
    {/* Logo & About */}
    <div className={styles.footerLogo}>
      <h3>TeamTasker</h3>
      <p>Simplifying task management and team collaboration worldwide.</p>
    </div>

    {/* Navigation */}
    <div>
      <h4 className={styles.footerHeading}>Company</h4>
      <ul className={styles.footerList}>
        <li><a href="#">About</a></li>
        <li><a href="#">Careers</a></li>
        <li><a href="#">Contact</a></li>
      </ul>
    </div>

    {/* Resources */}
    <div>
      <h4 className={styles.footerHeading}>Resources</h4>
      <ul className={styles.footerList}>
        <li><a href="#">Privacy Policy</a></li>
        <li><a href="#">Terms of Service</a></li>
        <li><a href="#">Help Center</a></li>
      </ul>
    </div>

    {/* Social Links */}
    <div>
      <h4 className={styles.footerHeading}>Connect</h4>
      <div className={styles.socialLinks}>
  <a href="#"><FontAwesomeIcon icon={faTwitter} /></a>
  <a href="#"><FontAwesomeIcon icon={faFacebook} /></a>
  <a href="#"><FontAwesomeIcon icon={faLinkedin} /></a>
  <a href="#"><FontAwesomeIcon icon={faInstagram} /></a>
</div>

    </div>
  </div>

  {/* Bottom Bar */}
  <div className={styles.footerBottom}>
    <p>© {year} TeamTasker. All rights reserved.</p>
  </div>
</footer>

      </div>
    </>
  )
}