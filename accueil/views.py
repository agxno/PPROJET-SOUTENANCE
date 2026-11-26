from django.contrib import messages
from django.shortcuts import redirect, render
from django.urls import reverse

from avis.models import Avis
from produits.models import Categorie, Produit

from .forms import ContactForm


# --- Intro (AirlockHero) ------------------------------------------------

BOT_UA = ("googlebot", "bingbot", "yandex", "duckduckbot", "baiduspider")
INTRO_COOKIE = "intro_seen"
INTRO_MAX_AGE = 60 * 60 * 24 * 30  # 30 jours


def intro(request):
    """Page d'intro plein écran (AirlockHero)."""
    return render(request, 'accueil/intro.html', {
        'video_url': '/static/videos/ma-video.mp4',
        'poster_url': '/static/img/ma-video-poster.jpg',
        'title': "LA PORTE S'OUVRE",
        'tagline': "Tout ce que tu connais tient dans la moitié du cadre.",
        'scroll_hint': 'DÉFILE',
        'skip_label': "Passer l'intro",
        'redirect_url': reverse('accueil:intro_done'),
    })


def intro_done(request):
    """Pose le cookie 'intro_seen' puis renvoie vers l'accueil."""
    response = redirect('accueil:accueil')
    response.set_cookie(
        INTRO_COOKIE, "1",
        max_age=INTRO_MAX_AGE,
        samesite="Lax",
        httponly=False,
    )
    return response


# --- Accueil ------------------------------------------------------------

def accueil(request):
    ua = request.META.get('HTTP_USER_AGENT', '').lower()
    is_bot = any(b in ua for b in BOT_UA)

    if request.GET.get('reset_intro'):
        response = redirect('accueil:intro')
        response.delete_cookie(INTRO_COOKIE)
        return response

    intro_seen = request.COOKIES.get(INTRO_COOKIE) == "1"

    if not is_bot and not intro_seen and not request.GET.get('no_intro'):
        return redirect('accueil:intro')

    return render(request, 'accueil/accueil.html', {
        'categories': Categorie.objects.all(),
        'nouveautes': Produit.objects.disponibles().order_by('-date_creation')[:4],
        'temoignages': (
            Avis.objects.filter(statut='publie', note__gte=4)
            .select_related('produit', 'utilisateur')[:3]
        ),
    })


# --- Pages statiques ----------------------------------------------------

def a_propos(request):
    return render(request, 'accueil/a_propos.html')


def contact(request):
    if request.method == 'POST':
        form = ContactForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, "Votre message a bien été envoyé. Nous vous répondrons rapidement.")
            return redirect('accueil:contact')
    else:
        form = ContactForm()
    return render(request, 'accueil/contact.html', {'form': form})