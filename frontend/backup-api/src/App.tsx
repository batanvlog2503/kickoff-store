import { BrowserRouter, Route, Routes } from 'react-router'
import { Footer } from './components/Footer.tsx'
import { Header } from './components/Header.tsx'
import { ProductDetailPage } from './pages/ProductDetailPage.tsx'
import { ProductListPage } from './pages/ProductListPage.tsx'

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<ProductListPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="*" element={<p className="page-message">Không tìm thấy trang.</p>} />
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}
