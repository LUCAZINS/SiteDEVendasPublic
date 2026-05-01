using System.Collections.Concurrent;

namespace BackEndSite1.Controllers
{
	public record NotificationDto(int PedidoId, string Numero, string Motivo, DateTime CriadoEm);

	public static class NotificationsStore
	{
		private static readonly ConcurrentDictionary<int, ConcurrentQueue<NotificationDto>> _store = new();

		public static void AddNotification(int estabelecimentoId, NotificationDto notification)
		{
			var queue = _store.GetOrAdd(estabelecimentoId, _ => new ConcurrentQueue<NotificationDto>());
			queue.Enqueue(notification);
		}

		public static IEnumerable<NotificationDto> GetNotifications(int estabelecimentoId)
		{
			if (!_store.TryGetValue(estabelecimentoId, out var queue)) return Enumerable.Empty<NotificationDto>();
			return queue.ToArray();
		}

		public static void ClearNotifications(int estabelecimentoId)
		{
			_store.TryRemove(estabelecimentoId, out _);
		}
	}
}

