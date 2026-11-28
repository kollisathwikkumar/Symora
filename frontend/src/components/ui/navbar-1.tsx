import { Navbar, NavbarProps } from '@/components/Navbar';

export const Navbar1 = (props: Partial<NavbarProps>) => {
  return (
    <Navbar
      currentPage={props.currentPage || 'landing'}
      onNavigate={props.onNavigate || (() => {})}
      {...props}
    />
  );
};

export default Navbar1;
