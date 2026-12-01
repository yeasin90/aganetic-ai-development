using backend.Models;

namespace backend.Services;

public sealed class InMemoryCarService : ICarService
{
    private readonly object _lock = new();
    private readonly List<Car> _cars =
    [
        new(1, "Toyota", "Corolla", 2020, 15000m, "Available"),
        new(2, "Honda", "Civic", 2021, 18000m, "Available"),
        new(3, "Ford", "Mustang", 2019, 28000m, "Sold"),
        new(4, "Chevrolet", "Malibu", 2022, 22000m, "Available"),
        new(5, "Tesla", "Model 3", 2023, 35000m, "Sold"),
        new(6, "BMW", "3 Series", 2020, 32000m, "Available"),
        new(7, "Nissan", "Altima", 2018, 14000m, "Sold"),
        new(8, "Hyundai", "Elantra", 2022, 19500m, "Available"),
        new(9, "Subaru", "Outback", 2021, 27000m, "Available"),
        new(10, "Kia", "Sportage", 2023, 26000m, "Sold")
    ];

    public IReadOnlyList<Car> GetAll()
    {
        lock (_lock)
        {
            return _cars.ToArray();
        }
    }

    public IReadOnlyList<Car> GetByStatus(string status)
    {
        lock (_lock)
        {
            return _cars.Where(car => car.Status == status).ToArray();
        }
    }

    public IReadOnlyList<Car> GetByMakeStartingWith(string letter)
    {
        lock (_lock)
        {
            return _cars.Where(car => car.Make.StartsWith(letter, StringComparison.OrdinalIgnoreCase)).ToArray();
        }
    }

    public Car? UpdateStatus(int id, string status)
    {
        lock (_lock)
        {
            var index = _cars.FindIndex(car => car.Id == id);
            if (index < 0)
            {
                return null;
            }

            var updatedCar = _cars[index] with { Status = status };
            _cars[index] = updatedCar;
            return updatedCar;
        }
    }
}
