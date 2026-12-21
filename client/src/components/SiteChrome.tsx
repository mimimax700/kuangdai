import { useState } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { Link } from "wouter";
import { LanguageSwitcher, TranslateTree, useLanguage } from "@/i18n";

type MenuGroup = { title: string; href: string; description: string };
type MenuItem = { label: string; groups: MenuGroup[] };

const menuItems: MenuItem[] = [
  { label: "产品中心", groups: [
    { title: "输送带产品", href: "/products", description: "浏览矿用输送带系列与应用方向" },
    { title: "钢丝绳芯输送带", href: "/products/steel-cord-belt", description: "查看长距离、高强度输送产品" },
    { title: "耐热耐候系列", href: "/products/heat-weather-resistant", description: "面向多种物料与现场环境" },
    { title: "产品选型咨询", href: "/contact", description: "提交工况，联系业务团队" },
  ]},
  { label: "行业应用", groups: [
    { title: "矿山连续输送", href: "/applications/mining-conveyor", description: "从工况理解到选型沟通" },
    { title: "客户项目案例", href: "/cases", description: "了解已核实并获授权的案例" },
    { title: "厂区与制造", href: "/factory", description: "查看制造现场与设备信息" },
  ]},
  { label: "服务与资源", groups: [
    { title: "服务介绍", href: "/services", description: "产品支持与项目协同入口" },
    { title: "行业资讯", href: "/news", description: "阅读矿山输送行业内容" },
    { title: "资质与专利", href: "/credentials", description: "查看经核实的企业资料" },
    { title: "企业资质", href: "/credentials/company", description: "查看企业资质证书资料" },
    { title: "产品检测报告", href: "/credentials/test-reports", description: "查看产品检测报告资料" },
    { title: "质量体系认证证书", href: "/credentials/quality-system", description: "查看质量体系认证证书资料" },
  ]},
  { label: "关于我们", groups: [
    { title: "企业介绍", href: "/about", description: "了解企业与矿业服务方向" },
    { title: "生产现场", href: "/factory", description: "走近厂区与团队" },
    { title: "联系业务", href: "/contact", description: "开启项目与采购沟通" },
  ]},
];

type CompanyBrand = { name: string; englishName?: string; logo?: string };

export function SiteHeader({ company }: { company: CompanyBrand }) {
  const { language } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const closeMenus = () => { setMobileOpen(false); setOpenMenu(null); };
  const brand = <>
    {company.logo || language === "en" ? <img className="brand-logo-image" src={language === "en" ? "/logo-en.svg" : company.logo} alt="" /> : <span className="brand-mark" aria-hidden="true"><span>K</span><i /></span>}
    <span className="brand-copy"><b>{company.name}</b><small>{language === "en" ? "MINING CONVEYOR SYSTEMS" : company.englishName || "MINING CONVEYOR SYSTEMS"}</small></span>
  </>;

  return <TranslateTree><header className="site-header">
    <Link className="brand" href="/" aria-label={language === "en" ? `${company.name} home` : `${company.name}首页`} onClick={closeMenus}>{brand}</Link>
    <nav className={mobileOpen ? "nav-links is-open" : "nav-links"} aria-label="主导航">
      {menuItems.map((item) => {
        const expanded = openMenu === item.label;
        return <div className={expanded ? "nav-menu is-expanded" : "nav-menu"} key={item.label} onMouseEnter={() => setOpenMenu(item.label)} onMouseLeave={() => setOpenMenu((value) => value === item.label ? null : value)}>
          <button className="nav-menu-trigger" type="button" aria-expanded={expanded} onClick={() => setOpenMenu(expanded ? null : item.label)}>{item.label}<ChevronDown size={14} /></button>
          <div className="nav-dropdown">
            <div className="dropdown-heading"><span>EXPLORE</span><b>{item.label}</b></div>
            <div className="dropdown-links">{item.groups.map((group) => <Link href={group.href} key={group.title} onClick={closeMenus}><b>{group.title}<ArrowUpRight size={14} /></b><small>{group.description}</small></Link>)}</div>
            <Link className="dropdown-feature" href="/contact" onClick={closeMenus}><span>MINING CONVEYOR SYSTEMS</span><b>让每一段输送，都有清晰的沟通入口。</b><small>联系业务团队 <ArrowUpRight size={14} /></small></Link>
          </div>
        </div>;
      })}
      <Link className="mobile-contact-link" href="/contact" onClick={closeMenus}>联系业务团队 <ArrowUpRight size={15} /></Link>
    </nav>
    <div className="header-actions"><LanguageSwitcher /><Link className="button button-small button-orange" href="/contact" onClick={closeMenus}>联系业务 <ArrowUpRight size={15} /></Link></div>
    <button className="menu-toggle" type="button" aria-label={mobileOpen ? "关闭导航" : "打开导航"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)}>{mobileOpen ? <X /> : <Menu />}</button>
  </header></TranslateTree>;
}

export function SiteFooter({ company }: { company: CompanyBrand }) {
  const { language } = useLanguage();
  return <TranslateTree><footer className="site-footer">
    <Link className="footer-brand" href="/">{company.logo || language === "en" ? <img className="brand-logo-image footer-logo-image" src={language === "en" ? "/logo-en.svg" : company.logo} alt="" /> : <span className="brand-mark" aria-hidden="true"><span>K</span><i /></span>}<span><b>{company.name}</b><small>{language === "en" ? "MINING CONVEYOR SYSTEMS" : company.englishName || "MINING CONVEYOR SYSTEMS"}</small></span></Link>
    <p>专业矿山输送产品与服务</p>
    <div className="footer-bottom"><span>© 2026 {company.name}</span><a href="/#top">返回顶部 ↑</a><span>DESIGNED FOR INDUSTRY</span></div>
  </footer></TranslateTree>;
}
