import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the login page', () => {
  render(<App />);
  const heading = screen.getByRole('heading', { name: /الدورات/i });
  expect(heading).toBeInTheDocument();
});

test('links to the signup page', () => {
  render(<App />);
  const signupLink = screen.getByRole('link', { name: /إنشاء حساب/i });
  expect(signupLink).toHaveAttribute('href', '/signup');
});