package io.github.doogitos.dashboard;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Widget "Bater ponto": um toque abre o app já registrando a marcação (o site trata ?acao=ponto&registrar=1). */
public class WidgetPonto extends AppWidgetProvider {
    static final String URL = "https://doogitos.github.io/dashboard-geral/?acao=ponto&registrar=1";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager gerente, int[] ids) {
        Intent abrir = new Intent(Intent.ACTION_VIEW, Uri.parse(URL), ctx, LauncherActivity.class);
        abrir.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        PendingIntent toque = PendingIntent.getActivity(ctx, 0, abrir,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_ponto);
            v.setOnClickPendingIntent(R.id.widget_raiz, toque);
            gerente.updateAppWidget(id, v);
        }
    }
}
