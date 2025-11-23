/* script.js — Biblioteca integrada + comportamentos do site
   - salva tudo em localStorage ('biblioteca_v2')
   - adicionar livro (capa via URL), abrir review, comentar, avaliar
   - tudo segregado; Home não invade Biblioteca
*/


const LS_KEY = 'biblioteca_v5'; // incrementado para limpar dados antigos


// lista inicial sugerida (você pode editar estas entradas)
let biblioteca = JSON.parse(localStorage.getItem(LS_KEY)) || [
  { titulo: "Príncipe Cruel", autor: "Holly Black", capa: "imagem/principe-cruel.jpg", descricao: "", comentarios: [], estrelas: 0 },
  { titulo: "A Rainha do Nada", autor: "Holly Black", capa: "imagem/rainha-do-nada.jpg", descricao: "", comentarios: [], estrelas: 0 },
  { titulo: "Rei Perverso", autor: "Holly Black", capa: "imagem/rei-perverso.jpg", descricao: "", comentarios: [], estrelas: 0 },
  { titulo: "A Hipótese do Amor", autor: "Ali Hazelwood", capa: "imagem/hipotese-do-amor.jpg", descricao: "", comentarios: [], estrelas: 0 },
];


function salvarBiblioteca() {
  localStorage.setItem(LS_KEY, JSON.stringify(biblioteca));
}


function escapeHtml(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}


function renderizarPrateleira() {
  const cont = document.getElementById('prateleiras');
  const bookCount = document.getElementById('bookCount');
  const pluralForm = document.getElementById('pluralForm');
 
  // Atualizar contador
  if (bookCount) {
    bookCount.textContent = biblioteca.length;
  }
 
  // Ajustar plural
  if (pluralForm) {
    pluralForm.textContent = biblioteca.length === 1 ? '' : 's';
  }
 
  cont.innerHTML = biblioteca.map((livro, idx) => {
    const capa = livro.capa && livro.capa.trim() !== "" ? livro.capa : 'imagem/placeholder.png';
    const stars = livro.estrelas ? '★'.repeat(livro.estrelas) : '';
    return `
      <div class="book-card" data-idx="${idx}" draggable="true" onclick="abrirReview(${idx})">
        <div class="cover" style="background-image:url('${escapeHtml(capa)}');"></div>
        <div class="book-title">${escapeHtml(livro.titulo)}</div>
        <div class="book-meta">${escapeHtml(livro.autor || '')} ${stars ? ' — ' + stars : ''}</div>
        <button class="delete-book-btn" onclick="removerLivro(event, ${idx})" title="Remover livro">✕</button>
      </div>
    `;
  }).join('');


  // Adicionar listeners para drag & drop
  const cards = cont.querySelectorAll('.book-card');
  cards.forEach(card => {
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.effectAllowed = 'move';
      e.target.closest('.book-card').classList.add('dragging');
    });


    card.addEventListener('dragend', (e) => {
      e.target.closest('.book-card').classList.remove('dragging');
    });


    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      const dragging = cont.querySelector('.dragging');
      if (dragging && card !== dragging) {
        card.parentNode.insertBefore(dragging, card);
      }
    });


    card.addEventListener('drop', (e) => {
      e.preventDefault();
      const fromIdx = parseInt(cont.querySelector('.dragging').getAttribute('data-idx'), 10);
      const toIdx = parseInt(card.getAttribute('data-idx'), 10);
     
      if (fromIdx !== toIdx) {
        [biblioteca[fromIdx], biblioteca[toIdx]] = [biblioteca[toIdx], biblioteca[fromIdx]];
        salvarBiblioteca();
        renderizarPrateleira();
      }
    });
  });
}


// abrir review (preenche a seção #reviewContent)
function abrirReview(idx) {
  const livro = biblioteca[idx];
  const capa = livro.capa && livro.capa.trim() !== "" ? livro.capa : 'capas/placeholder.png';
  const reviewArea = document.getElementById('reviewContent');
  reviewArea.innerHTML = `
    <a href="#" class="botao-voltar josefin-sans" style="display:inline-block;margin-bottom:16px;" onclick="showSection('bookshelf'); return false;">
      <i class="fas fa-chevron-left"></i> Voltar para a Prateleira
    </a>
    <div class="review-header">
      <div class="cover-large" style="background-image:url('${escapeHtml(capa)}');"></div>
      <div class="review-body">
        <h2>${escapeHtml(livro.titulo)}</h2>
        <div class="rating">Avaliação: <span id="ratingDisplay">${'★'.repeat(livro.estrelas)}</span></div>
        <div id="starPicker" class="stars">
          ${[1,2,3,4,5].map(n => `<span data-n="${n}" class="${n<=livro.estrelas ? 'on' : ''}">★</span>`).join(' ')}
        </div>
        <p style="margin-top:10px;color:#444">${escapeHtml(livro.descricao || '')}</p>
        <button onclick="promptComentario(${idx})" class="botao-adicionar josefin-sans" style="margin-top:10px;">➕ Adicionar Comentário</button>
      </div>
    </div>


    <div class="review-body" style="margin-top:18px;">
      <h3>Comentários</h3>
      <div id="commentsList">
        ${livro.comentarios.length ? livro.comentarios.map((c,i) => `
            <div class="comment-bubble">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div style="max-width:85%">${escapeHtml(c)}</div>
                <div><button class="delete-comment" onclick="apagarComentario(${idx}, ${i})">apagar</button></div>
              </div>
            </div>
          `).join('') : '<p style="color:#666">Ainda não há comentários — seja a primeira!</p>'}
      </div>
    </div>
  `;


  // configura as estrelas interativas
  const starPicker = document.getElementById('starPicker');
  if (starPicker) {
    starPicker.querySelectorAll('span').forEach(span => {
      span.addEventListener('click', () => {
        const nota = parseInt(span.getAttribute('data-n'), 10);
        setRating(idx, nota);
        abrirReview(idx); // reabrir para atualizar a UI
        location.hash = '#review';
      });
    });
  }


  // mostrar a seção de review usando a navegação controlada (evita mudança automática de hash ao rolar)
  showSection('review');
}


// Função para converter imagem para base64
function imageToBase64(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}


// adicionar livro pela UI - CONSOLIDADO
document.addEventListener('DOMContentLoaded', () => {
  console.log('✓ DOMContentLoaded - adicionando listeners');
 
  renderizarPrateleira();


  const btn = document.getElementById('btnAdicionarLivro');
  const pasteArea = document.getElementById('imagePasteArea');
  const capaInput = document.getElementById('novaCapa');
  const previewImage = document.getElementById('previewImage');


  // Colar imagem com Ctrl+V
  document.addEventListener('paste', async (e) => {
    if (!pasteArea) return;
    const items = e.clipboardData?.items;
    if (!items) return;


    for (let item of items) {
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = item.getAsFile();
        const base64 = await imageToBase64(blob);
        capaInput.value = base64;
        previewImage.src = base64;
        previewImage.style.display = 'block';
        pasteArea.style.borderColor = 'var(--vermelho-principal)';
        console.log('✓ Imagem colada com sucesso!');
        return;
      }
    }
  });


  // Arrastar e soltar
  if (pasteArea) {
    pasteArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      pasteArea.classList.add('dragover');
    });


    pasteArea.addEventListener('dragleave', () => {
      pasteArea.classList.remove('dragover');
    });


    pasteArea.addEventListener('drop', async (e) => {
      e.preventDefault();
      pasteArea.classList.remove('dragover');
      const files = e.dataTransfer?.files;
      if (!files) return;


      for (let file of files) {
        if (file.type.indexOf('image') !== -1) {
          const base64 = await imageToBase64(file);
          capaInput.value = base64;
          previewImage.src = base64;
          previewImage.style.display = 'block';
          pasteArea.style.borderColor = 'var(--vermelho-principal)';
          console.log('✓ Imagem arrastada com sucesso!');
          return;
        }
      }
    });
  }


  // Adicionar novo livro - SIMPLIFICADO
  if (btn) {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
     
      try {
        const titulo = (document.getElementById('novoTitulo')?.value || '').trim();
        const autor = (document.getElementById('novoAutor')?.value || '').trim();
        const capa = (document.getElementById('novaCapa')?.value || '').trim();
        const descricao = (document.getElementById('novaDescricao')?.value || '').trim();


        if (!titulo) {
          alert('Digite o título do livro!');
          document.getElementById('novoTitulo')?.focus();
          return;
        }


        if (capa && !capa.startsWith('data:') && !capa.startsWith('http')) {
          alert('Cole um link (https://) ou uma imagem!');
          return;
        }


        biblioteca.push({ titulo, autor, capa: capa || '', descricao, comentarios: [], estrelas: 0 });
        salvarBiblioteca();
        alert('✓ Livro adicionado!');
       
        // Limpar formulário
        document.getElementById('novoTitulo').value = '';
        document.getElementById('novoAutor').value = '';
        document.getElementById('novaCapa').value = '';
        document.getElementById('novaDescricao').value = '';
       
        const previewImg = document.getElementById('previewImage');
        if (previewImg) {
          previewImg.style.display = 'none';
          previewImg.src = '';
        }
       
        if (pasteArea) {
          pasteArea.style.borderColor = '#d4c3a3';
        }
       
        renderizarPrateleira();
        showSection('bookshelf');
      } catch (erro) {
        console.error('Erro ao adicionar livro:', erro);
        alert('Erro ao adicionar livro. Tente novamente!');
      }
    });
  }
 
  // Navegação e seções
  const secs = document.querySelectorAll('section');
  if (secs.length) {
    showSection('home');
  }


  function handleNavClick(e){
    const item = e.currentTarget;
    const targetId = item.getAttribute('data-target');
    if (!targetId) return;
    e.preventDefault();
    showSection(targetId);
  }


  document.querySelectorAll('.menu-item').forEach(a => a.addEventListener('click', handleNavClick));


  const goBtn = document.getElementById('goToMenu');
  if (goBtn) goBtn.addEventListener('click', handleNavClick);


  document.querySelectorAll('a[href^="#"]').forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href === '#') return;
    const id = href.slice(1);
    if (document.getElementById(id)){
      a.addEventListener('click', (e) => {
        e.preventDefault();
        showSection(id);
      });
    }
  });
});


// Abre/fecha envelope (cartas estilizadas)
function openCard(card) {
  if (!card) return;
  card.classList.toggle('open');
}


// prompt para comentário
function promptComentario(idx) {
  const text = prompt('Escreva seu comentário sobre o livro:');
  if (text && text.trim() !== '') {
    biblioteca[idx].comentarios.push(text.trim());
    salvarBiblioteca();
    abrirReview(idx);
  }
}


// apagar comentário
function apagarComentario(idxLivro, idxComentario) {
  if (!confirm('Apagar este comentário?')) return;
  biblioteca[idxLivro].comentarios.splice(idxComentario, 1);
  salvarBiblioteca();
  abrirReview(idxLivro);
}


// set rating
function setRating(idxLivro, nota) {
  biblioteca[idxLivro].estrelas = nota;
  salvarBiblioteca();
}


// remover livro
function removerLivro(event, idx) {
  event.stopPropagation(); // impede abrir a review
  if (confirm(`Tem certeza que quer remover "${biblioteca[idx].titulo}"?`)) {
    biblioteca.splice(idx, 1);
    salvarBiblioteca();
    renderizarPrateleira();
  }
}


// inicialização
(function init(){
  console.log('🔄 Inicializando biblioteca...');
  console.log('LS_KEY:', LS_KEY);
  console.log('localStorage getItem:', localStorage.getItem(LS_KEY));
  salvarBiblioteca(); // garante persistência
  console.log('✓ Biblioteca inicializada com', biblioteca.length, 'livros');
})();


// Função que mostra somente a seção indicada (esconde as demais)
function showSection(sectionId){
  const sections = document.querySelectorAll('section');
  sections.forEach(s => {
    if (s.id === sectionId) s.classList.remove('hidden-section');
    else s.classList.add('hidden-section');
  });
  // rola para o topo para garantir posição previsível
  window.scrollTo({ top: 0 });
}


// EXPANDIR/RECOLHER VÍDEO (Singing Section)
function expandVideo(card) {
  if (!card) return;
  const video = card.querySelector('video');
  const singingSection = document.getElementById('singing-section');
  const isExpanding = !card.classList.contains('expanded');


  // recolhe outros expandidos e pausa seus vídeos
  document.querySelectorAll('.video-card.expanded').forEach(c => {
    if (c !== card) {
      c.classList.remove('expanded');
      const otherVideo = c.querySelector('video');
      if (otherVideo) otherVideo.pause();
    }
  });


  // alterna estado do card
  card.classList.toggle('expanded');


  // alterna backdrop
  if (isExpanding) {
    singingSection?.classList.add('video-expanded');
  } else {
    singingSection?.classList.remove('video-expanded');
  }


  // play/pause automático
  if (video) {
    if (isExpanding) {
      video.play().catch(err => console.log('Autoplay bloqueado:', err));
    } else {
      video.pause();
    }
  }
}


// Fechar vídeo expandido com ESC ou clique fora
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const expanded = document.querySelector('.video-card.expanded');
    if (expanded) {
      expandVideo(expanded);
    }
  }
});


// Clique fora do vídeo para fechar
document.addEventListener('click', (e) => {
  const expanded = document.querySelector('.video-card.expanded');
  if (expanded && e.target === e.currentTarget) {
    // se clicou no backdrop (fora do vídeo)
    if (!e.target.closest('.video-card')) {
      expandVideo(expanded);
    }
  }
});


// FULLSCREEN PARA VÍDEOS (compatível com navegadores modernos)
function requestVideoFullscreen(videoElement) {
  if (!videoElement) return;
 
  const requestFullscreen = videoElement.requestFullscreen
    || videoElement.webkitRequestFullscreen
    || videoElement.mozRequestFullScreen
    || videoElement.msRequestFullscreen;


  if (requestFullscreen) {
    requestFullscreen.call(videoElement).catch(err => {
      console.log('Fullscreen não disponível:', err);
    });
  }
}
