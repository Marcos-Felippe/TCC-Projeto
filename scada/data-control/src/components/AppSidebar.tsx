
import { Monitor, Settings, Zap, LogOut, X } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAuth } from '@/hooks/useAuth';

const menuItems = [
  {
    title: 'Dashboard',
    url: '/',
    icon: Monitor,
  },
  {
    title: 'Controle de Atuadores',
    url: '/atuadores',
    icon: Settings,
  },
];

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const location = useLocation();
  const { logout } = useAuth();
  const collapsed = state === 'collapsed';

  const handleLogout = () => {
    logout();
  };

  const handleCloseMobile = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar 
      className={`${collapsed ? 'w-16' : 'w-60'} bg-gray-800 border-gray-700`} 
      collapsible="icon"
    >
      <SidebarHeader className="border-b border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className={`flex items-center gap-3 ${collapsed ? 'justify-center w-full' : ''}`}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 flex-shrink-0">
              <Zap className="h-5 w-5 text-white" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-white">DataControl</span>
                <span className="text-xs text-gray-400">SCADA WEB</span>
              </div>
            )}
          </div>
          {/* Botão de fechar para mobile */}
          {isMobile && (
            <button
              onClick={handleCloseMobile}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-700 hover:text-white transition-colors md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </SidebarHeader>
      
      <SidebarContent className="bg-gray-800">
        <SidebarGroup>
          <SidebarGroupLabel className={`${collapsed ? 'sr-only' : ''} text-gray-300 text-xs uppercase tracking-wider`}>
            Navegação
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end
                      onClick={handleCloseMobile}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-lg border-l-4 border-blue-400'
                            : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        }`
                      }
                    >
                      <item.icon className="h-4 w-4 flex-shrink-0" />
                      {!collapsed && <span className="font-medium">{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              
              {/* Item de Logout */}
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <button
                    onClick={() => {
                      handleLogout();
                      handleCloseMobile();
                    }}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 text-gray-300 hover:bg-gray-700 hover:text-white w-full text-left"
                  >
                    <LogOut className="h-4 w-4 flex-shrink-0" />
                    {!collapsed && <span className="font-medium">Sair</span>}
                  </button>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-gray-700 p-4">
        {!collapsed ? (
          <div className="text-center text-xs text-gray-400">
            <p className="font-medium text-gray-300">Marcos Felippe</p>
            <p>2025</p>
          </div>
        ) : (
          <div className="text-center text-xs text-gray-400">
            <p className="font-medium text-gray-300">MF</p>
            <p>25</p>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
